import { create } from 'zustand'
import type { AuthContext, LoginRequest, MenuNode, User } from '@/types/api'
import { isApiError, isUnauthenticatedError } from '@/api/errors'
import * as authService from '@/api/services/auth'

let inFlightBootstrap: Promise<boolean> | null = null
let bootstrapSeq = 0
let sessionEpoch = 0
let sessionClearedHandler: (() => void) | null = null

/**
 * Returns the monotonically increasing session epoch used to ignore stale in-flight auth responses.
 */
export function getSessionEpoch(): number {
  return sessionEpoch
}

/**
 * Refreshes the auth context without rejecting the caller's mutation, logging a warning on failure.
 */
export async function refreshAuthContextSafely(
  refreshMe: () => Promise<unknown>,
  source: string
): Promise<void> {
  try {
    await refreshMe()
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn(
      `[auth] Failed to refresh auth context (${source}):`,
      error instanceof Error ? error.message : String(error)
    )
  }
}

/**
 * Registers a cleanup callback (such as clearing TanStack Query cache) invoked whenever the auth session is reset.
 */
export function registerSessionClearedHandler(
  handler: (() => void) | null
): void {
  sessionClearedHandler = handler
}

interface AuthStoreState {
  user: User | null
  permissions: string[]
  menus: MenuNode[]
  isBootstrapped: boolean
  isBootstrapping: boolean
  networkFailure: boolean
  authErrorStatus: number | null
  isAuthenticated: boolean
  setAuthContext: (context: AuthContext) => void
  clearSession: () => void
  reset: () => void
  bootstrap: (force?: boolean) => Promise<boolean>
  refreshMe: () => Promise<AuthContext>
  login: (payload: LoginRequest) => Promise<AuthContext>
  logout: () => Promise<void>
  hasPermission: (permission: string) => boolean
  hasAnyPermission: (required: readonly string[]) => boolean
  hasAllPermissions: (required: readonly string[]) => boolean
}

const INITIAL_SESSION_STATE = {
  user: null as User | null,
  permissions: [] as string[],
  menus: [] as MenuNode[],
  isAuthenticated: false,
}

/**
 * Ephemeral in-memory auth session state.
 * User, permissions, and menus are intentionally NEVER persisted to browser storage;
 * cookie-backed JWT sessions are rehydrated on demand via `GET /auth/me`.
 */
export const useAuthStore = create<AuthStoreState>()((set, get) => ({
  ...INITIAL_SESSION_STATE,
  isBootstrapped: false,
  isBootstrapping: false,
  networkFailure: false,
  authErrorStatus: null,

  setAuthContext: (context) => {
    set({
      user: context.user,
      permissions: [...context.permissions],
      menus: [...context.menus],
      isAuthenticated: true,
      isBootstrapped: true,
      networkFailure: false,
      authErrorStatus: null,
    })
  },

  clearSession: () => {
    set({
      ...INITIAL_SESSION_STATE,
      isBootstrapped: true,
      isBootstrapping: false,
      networkFailure: false,
      authErrorStatus: null,
    })
  },

  reset: () => {
    sessionEpoch += 1
    bootstrapSeq += 1
    inFlightBootstrap = null
    get().clearSession()
    sessionClearedHandler?.()
  },

  bootstrap: async (force = false) => {
    const state = get()
    if (!force && state.isBootstrapped && !state.networkFailure) {
      return state.isAuthenticated
    }

    if (inFlightBootstrap && !force) {
      return inFlightBootstrap
    }

    set({ isBootstrapping: true, networkFailure: false, authErrorStatus: null })
    const seq = ++bootstrapSeq
    const epoch = sessionEpoch

    const run = (async () => {
      try {
        const context = await authService.getMe()
        if (sessionEpoch !== epoch || bootstrapSeq !== seq) return false
        get().setAuthContext(context)
        return true
      } catch (error) {
        if (sessionEpoch !== epoch || bootstrapSeq !== seq) return false
        if (isUnauthenticatedError(error)) {
          get().clearSession()
          return false
        }

        if (
          isApiError(error) &&
          error.status === 403 &&
          error.code !== 'CSRF_INVALID'
        ) {
          set({
            ...INITIAL_SESSION_STATE,
            isBootstrapped: true,
            networkFailure: false,
            authErrorStatus: 403,
          })
          return false
        }

        set({
          ...INITIAL_SESSION_STATE,
          isBootstrapped: false,
          networkFailure: true,
          authErrorStatus: null,
        })
        return false
      } finally {
        if (sessionEpoch === epoch && bootstrapSeq === seq) {
          inFlightBootstrap = null
          set({ isBootstrapping: false })
        }
      }
    })()

    inFlightBootstrap = run
    return run
  },

  refreshMe: async () => {
    const seq = ++bootstrapSeq
    const epoch = sessionEpoch
    inFlightBootstrap = null
    set({ isBootstrapping: false })
    const context = await authService.getMe()
    if (sessionEpoch === epoch && bootstrapSeq === seq) {
      get().setAuthContext(context)
    }
    return context
  },

  login: async (payload) => {
    const context = await authService.login(payload)
    sessionEpoch += 1
    bootstrapSeq += 1
    inFlightBootstrap = null
    set({ isBootstrapping: false })
    sessionClearedHandler?.()
    get().setAuthContext(context)
    return context
  },

  logout: async () => {
    try {
      await authService.logout()
    } finally {
      get().reset()
    }
  },

  hasPermission: (permission) => get().permissions.includes(permission),

  hasAnyPermission: (required) => {
    const current = get().permissions
    return required.some((permission) => current.includes(permission))
  },

  hasAllPermissions: (required) => {
    const current = get().permissions
    return required.every((permission) => current.includes(permission))
  },
}))

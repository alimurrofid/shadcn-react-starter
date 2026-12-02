import { create } from 'zustand'
import type { AuthContext, LoginRequest, MenuNode, User } from '@/types/api'
import { isUnauthenticatedError } from '@/api/errors'
import * as authService from '@/api/services/auth'

let inFlightBootstrap: Promise<boolean> | null = null
let bootstrapSeq = 0
let sessionClearedHandler: (() => void) | null = null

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

  setAuthContext: (context) => {
    set({
      user: context.user,
      permissions: [...context.permissions],
      menus: [...context.menus],
      isAuthenticated: true,
      isBootstrapped: true,
      networkFailure: false,
    })
  },

  clearSession: () => {
    set({
      ...INITIAL_SESSION_STATE,
      isBootstrapped: true,
      isBootstrapping: false,
      networkFailure: false,
    })
  },

  reset: () => {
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

    set({ isBootstrapping: true, networkFailure: false })
    const seq = ++bootstrapSeq

    const run = (async () => {
      try {
        const context = await authService.getMe()
        if (bootstrapSeq !== seq) return false
        get().setAuthContext(context)
        return true
      } catch (error) {
        if (bootstrapSeq !== seq) return false
        if (isUnauthenticatedError(error)) {
          get().clearSession()
          return false
        }

        set({
          ...INITIAL_SESSION_STATE,
          isBootstrapped: false,
          networkFailure: true,
        })
        return false
      } finally {
        if (bootstrapSeq === seq) {
          inFlightBootstrap = null
          set({ isBootstrapping: false })
        }
      }
    })()

    inFlightBootstrap = run
    return run
  },

  refreshMe: async () => {
    const context = await authService.getMe()
    get().setAuthContext(context)
    return context
  },

  login: async (payload) => {
    const context = await authService.login(payload)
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

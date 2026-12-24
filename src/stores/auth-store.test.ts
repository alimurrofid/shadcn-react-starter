import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthContext } from '@/types/api'
import { ApiError } from '@/api/errors'
import * as authService from '@/api/services/auth'
import {
  getSessionEpoch,
  registerSessionClearedHandler,
  useAuthStore,
} from './auth-store'

vi.mock('@/api/services/auth', () => ({
  getMe: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
}))

const sampleContext: AuthContext = {
  user: {
    m_users_id: 1,
    name: 'Super Admin',
    username: 'superadmin',
    email: 'superadmin@example.com',
    phone: null,
    address: null,
    is_active: true,
    last_login_at: '2026-01-01T00:00:00.000Z',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: null,
  },
  permissions: ['dashboard.view', 'products.view', 'users.view'],
  menus: [
    {
      m_menus_id: 1,
      code: 'dashboard',
      name: 'Dashboard',
      url: '/dashboard',
      icon: 'LayoutDashboard',
      parent_id: null,
      sort_order: 1,
      permission_id: 1,
      permission_code: 'dashboard.view',
      is_active: true,
      children: [],
    },
  ],
}

describe('useAuthStore', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    registerSessionClearedHandler(null)
    useAuthStore.setState({
      user: null,
      permissions: [],
      menus: [],
      isAuthenticated: false,
      isBootstrapped: false,
      isBootstrapping: false,
      networkFailure: false,
      authErrorStatus: null,
    })
  })

  it('starts unauthenticated in memory without writing user data to storage', () => {
    const state = useAuthStore.getState()
    expect(state.user).toBeNull()
    expect(state.permissions).toEqual([])
    expect(state.menus).toEqual([])
    expect(state.isAuthenticated).toBe(false)
    expect(window.localStorage.length).toBe(0)
  })

  it('bootstraps once concurrently and populates user, permissions, and menus', async () => {
    vi.mocked(authService.getMe).mockResolvedValue(sampleContext)

    const [first, second] = await Promise.all([
      useAuthStore.getState().bootstrap(),
      useAuthStore.getState().bootstrap(),
    ])

    expect(first).toBe(true)
    expect(second).toBe(true)
    expect(authService.getMe).toHaveBeenCalledTimes(1)

    const state = useAuthStore.getState()
    expect(state.isAuthenticated).toBe(true)
    expect(state.user?.username).toBe('superadmin')
    expect(state.hasPermission('dashboard.view')).toBe(true)
    expect(state.hasAnyPermission(['missing.perm', 'users.view'])).toBe(true)
    expect(state.hasAllPermissions(['dashboard.view', 'products.view'])).toBe(
      true
    )
    expect(state.hasAllPermissions(['dashboard.view', 'roles.delete'])).toBe(
      false
    )
    expect(window.localStorage.length).toBe(0)
  })

  it('marks bootstrapped and unauthenticated on 401 without setting networkFailure', async () => {
    vi.mocked(authService.getMe).mockRejectedValue(
      new ApiError({
        status: 401,
        code: 'UNAUTHENTICATED',
        message: 'Unauthorized',
      })
    )

    const ok = await useAuthStore.getState().bootstrap()

    expect(ok).toBe(false)
    const state = useAuthStore.getState()
    expect(state.isAuthenticated).toBe(false)
    expect(state.isBootstrapped).toBe(true)
    expect(state.networkFailure).toBe(false)
  })

  it('flags networkFailure on non-401 errors so future guards can retry', async () => {
    vi.mocked(authService.getMe).mockRejectedValue(new Error('Network down'))

    const ok = await useAuthStore.getState().bootstrap()

    expect(ok).toBe(false)
    const state = useAuthStore.getState()
    expect(state.isAuthenticated).toBe(false)
    expect(state.isBootstrapped).toBe(false)
    expect(state.networkFailure).toBe(true)
  })

  it('logs in, clears session on logout, and triggers reset callback', async () => {
    const onCleared = vi.fn()
    registerSessionClearedHandler(onCleared)
    vi.mocked(authService.login).mockResolvedValue(sampleContext)
    vi.mocked(authService.logout).mockResolvedValue(undefined)

    await useAuthStore.getState().login({
      username: 'superadmin',
      password: 'password',
      remember: false,
    })
    expect(useAuthStore.getState().isAuthenticated).toBe(true)
    expect(onCleared).toHaveBeenCalledTimes(1)

    await useAuthStore.getState().logout()

    expect(authService.logout).toHaveBeenCalledOnce()
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
    expect(useAuthStore.getState().user).toBeNull()
    expect(onCleared).toHaveBeenCalledTimes(2)
  })

  it('increments sessionEpoch, clears cache on login, and prevents stale bootstrap overwrite', async () => {
    const onCleared = vi.fn()
    registerSessionClearedHandler(onCleared)
    const epochBefore = getSessionEpoch()

    let resolveBootstrap!: (value: AuthContext) => void
    vi.mocked(authService.getMe).mockReturnValueOnce(
      new Promise<AuthContext>((resolve) => {
        resolveBootstrap = resolve
      })
    )
    const newUserContext: AuthContext = {
      ...sampleContext,
      user: { ...sampleContext.user, m_users_id: 2, username: 'freshuser' },
    }
    vi.mocked(authService.login).mockResolvedValue(newUserContext)

    const bootstrapPromise = useAuthStore.getState().bootstrap()
    await useAuthStore.getState().login({
      username: 'freshuser',
      password: 'password',
      remember: false,
    })

    expect(getSessionEpoch()).toBe(epochBefore + 1)
    expect(onCleared).toHaveBeenCalledOnce()
    expect(useAuthStore.getState().user?.username).toBe('freshuser')

    resolveBootstrap(sampleContext)
    await expect(bootstrapPromise).resolves.toBe(false)
    expect(useAuthStore.getState().user?.username).toBe('freshuser')
  })

  it('prevents stale bootstrap from overwriting refreshMe and ignores refreshMe after reset', async () => {
    let resolveBootstrap!: (value: AuthContext) => void
    let resolveRefresh!: (value: AuthContext) => void

    vi.mocked(authService.getMe)
      .mockReturnValueOnce(
        new Promise<AuthContext>((resolve) => {
          resolveBootstrap = resolve
        })
      )
      .mockResolvedValueOnce({
        ...sampleContext,
        user: { ...sampleContext.user, username: 'refreshed' },
      })
      .mockReturnValueOnce(
        new Promise<AuthContext>((resolve) => {
          resolveRefresh = resolve
        })
      )

    const bootstrapPromise = useAuthStore.getState().bootstrap()
    await useAuthStore.getState().refreshMe()

    resolveBootstrap(sampleContext)
    await expect(bootstrapPromise).resolves.toBe(false)
    expect(useAuthStore.getState().user?.username).toBe('refreshed')

    const pendingRefresh = useAuthStore.getState().refreshMe()
    useAuthStore.getState().reset()
    resolveRefresh(sampleContext)
    await pendingRefresh
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
    expect(useAuthStore.getState().user).toBeNull()
  })

  it('records authErrorStatus 403 on non-CSRF forbidden bootstrap response', async () => {
    vi.mocked(authService.getMe).mockRejectedValue(
      new ApiError({
        status: 403,
        code: 'FORBIDDEN',
        message: 'Account disabled',
      })
    )

    await expect(useAuthStore.getState().bootstrap()).resolves.toBe(false)
    expect(useAuthStore.getState().authErrorStatus).toBe(403)
    expect(useAuthStore.getState().networkFailure).toBe(false)
    expect(useAuthStore.getState().isBootstrapped).toBe(true)
  })
})

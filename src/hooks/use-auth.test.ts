import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthContext } from '@/types/api'
import { LOGIN_PATH } from '@/constants/app'
import { useAuth } from './use-auth'

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  toastSuccess: vi.fn(),
  toastWarning: vi.fn(),
  store: {
    user: null as AuthContext['user'] | null,
    permissions: [] as string[],
    menus: [] as AuthContext['menus'],
    isAuthenticated: false,
    isBootstrapping: false,
    hasPermission: (_permission: string): boolean => false,
    hasAnyPermission: (_permissions: readonly string[]): boolean => false,
    hasAllPermissions: (_permissions: readonly string[]): boolean => false,
    login: vi.fn(),
    logout: vi.fn(),
    refreshMe: vi.fn(),
  },
}))

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: Object.assign(
    (selector: (state: typeof mocks.store) => unknown) => selector(mocks.store),
    { getState: () => mocks.store }
  ),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => mocks.navigate,
}))

vi.mock('sonner', () => ({
  toast: {
    success: mocks.toastSuccess,
    warning: mocks.toastWarning,
  },
}))

const context: AuthContext = {
  user: {
    m_users_id: 1,
    name: 'Product Viewer',
    username: 'viewer',
    email: 'viewer@example.com',
    phone: null,
    address: null,
    is_active: true,
    last_login_at: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: null,
  },
  permissions: ['products.view'],
  menus: [],
}

describe('useAuth', () => {
  let api: ReturnType<typeof useAuth>
  let container: HTMLDivElement
  let root: Root

  function Harness() {
    api = useAuth()
    return null
  }

  beforeEach(async () => {
    vi.clearAllMocks()
    mocks.navigate.mockResolvedValue(undefined)
    mocks.store.user = null
    mocks.store.permissions = ['products.view']
    mocks.store.menus = []
    mocks.store.isAuthenticated = true
    mocks.store.isBootstrapping = false
    mocks.store.hasPermission = (permission: string) =>
      mocks.store.permissions.includes(permission)
    mocks.store.hasAnyPermission = (permissions: readonly string[]) =>
      permissions.some((permission) =>
        mocks.store.permissions.includes(permission)
      )
    mocks.store.hasAllPermissions = (permissions: readonly string[]) =>
      permissions.every((permission) =>
        mocks.store.permissions.includes(permission)
      )
    mocks.store.login.mockResolvedValue(context)
    mocks.store.logout.mockResolvedValue(undefined)

    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root.render(createElement(Harness))
    })
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })
    container.remove()
  })

  it('lands on the first permitted module when logging in without a redirect', async () => {
    await act(async () => {
      await api.login({
        username: 'viewer',
        password: 'password',
        remember: false,
      })
    })

    expect(mocks.toastSuccess).toHaveBeenCalledWith('signIn.success')
    expect(mocks.navigate).toHaveBeenCalledWith({
      to: '/products',
      replace: true,
    })
  })

  it('keeps explicit safe redirects after login and rejects unsafe ones', async () => {
    await act(async () => {
      await api.login(
        { username: 'viewer', password: 'password', remember: false },
        '/products?page=2'
      )
    })
    expect(mocks.navigate).toHaveBeenLastCalledWith({
      href: '/products?page=2',
      replace: true,
    })

    await act(async () => {
      await api.login(
        { username: 'viewer', password: 'password', remember: false },
        'https://evil.example'
      )
    })
    expect(mocks.navigate).toHaveBeenLastCalledWith({
      to: '/products',
      replace: true,
    })
  })

  it('shows the warning toast and still navigates when server logout fails', async () => {
    mocks.store.logout.mockImplementationOnce(async () => {
      mocks.store.permissions = []
      throw new Error('Network down')
    })

    await act(async () => {
      await api.logout('/auth/sign-in?redirect=%2Fdashboard')
    })

    expect(mocks.toastWarning).toHaveBeenCalledWith('logout.partialWarning')
    expect(mocks.toastSuccess).not.toHaveBeenCalled()
    expect(mocks.navigate).toHaveBeenCalledWith({
      to: LOGIN_PATH,
      search: { redirect: '/products' },
      replace: true,
    })
  })

  it('shows the success toast and navigates with sanitized redirect on logout', async () => {
    await act(async () => {
      await api.logout('/dashboard?tab=1')
    })

    expect(mocks.toastSuccess).toHaveBeenCalledWith('logout.success')
    expect(mocks.toastWarning).not.toHaveBeenCalled()
    expect(mocks.navigate).toHaveBeenCalledWith({
      to: LOGIN_PATH,
      search: { redirect: '/dashboard?tab=1' },
      replace: true,
    })
  })
})

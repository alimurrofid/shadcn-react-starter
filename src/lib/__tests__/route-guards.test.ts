import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '@/stores/auth-store'
import {
  redirectIfAuthenticated,
  requireAnyPermission,
  requireAuth,
  requirePermission,
} from '../route-guards'

function captureRedirect(
  fn: () => unknown | Promise<unknown>
): Promise<unknown> {
  return Promise.resolve()
    .then(fn)
    .then(() => null)
    .catch((err: unknown) => err)
}

describe('route-guards', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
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

  it('redirects unauthenticated requests to /auth/sign-in with sanitized redirect', async () => {
    useAuthStore.setState({
      bootstrap: vi.fn().mockResolvedValue(false),
      isAuthenticated: false,
      networkFailure: false,
    })

    const thrown = (await captureRedirect(() =>
      requireAuth('/products?page=2')
    )) as { options?: { to?: string; search?: { redirect?: string } } }

    expect(thrown?.options?.to).toBe('/auth/sign-in')
    expect(thrown?.options?.search?.redirect).toBe('/products?page=2')
  })

  it('redirects to /500 when session bootstrap hits a network failure', async () => {
    useAuthStore.setState({
      bootstrap: vi.fn().mockResolvedValue(false),
      isAuthenticated: false,
      networkFailure: true,
    })

    const thrown = (await captureRedirect(() => requireAuth('/products'))) as {
      options?: { to?: string }
    }

    expect(thrown?.options?.to).toBe('/500')
  })

  it('redirects to /403 when session bootstrap receives forbidden status', async () => {
    useAuthStore.setState({
      bootstrap: vi.fn().mockResolvedValue(false),
      isAuthenticated: false,
      networkFailure: false,
      authErrorStatus: 403,
    })

    const thrown = (await captureRedirect(() => requireAuth('/products'))) as {
      options?: { to?: string }
    }

    expect(thrown?.options?.to).toBe('/403')
  })

  it('allows authenticated users and blocks external open redirects', async () => {
    useAuthStore.setState({
      bootstrap: vi.fn().mockResolvedValue(true),
      isAuthenticated: true,
      permissions: ['dashboard.view'],
    })

    await expect(requireAuth('/products')).resolves.toBeUndefined()

    const guestRedirect = (await captureRedirect(() =>
      redirectIfAuthenticated('https://evil.example')
    )) as { options?: { to?: string } }
    expect(guestRedirect?.options?.to).toBe('/dashboard')
  })

  it('uses a permission-aware landing route for authenticated guest redirects', async () => {
    useAuthStore.setState({
      bootstrap: vi.fn().mockResolvedValue(true),
      isAuthenticated: true,
      permissions: ['products.view'],
    })

    const guestRedirect = (await captureRedirect(() =>
      redirectIfAuthenticated()
    )) as { options?: { to?: string } }
    expect(guestRedirect?.options?.to).toBe('/products')
  })

  it('redirects to /403 when required permission is missing', async () => {
    useAuthStore.setState({
      permissions: ['dashboard.view'],
    })

    expect(() => requirePermission('dashboard.view')).not.toThrow()
    expect(() =>
      requireAnyPermission(['products.view', 'dashboard.view'])
    ).not.toThrow()

    const deniedSingle = (await captureRedirect(() =>
      requirePermission('products.view')
    )) as { options?: { to?: string } }
    expect(deniedSingle?.options?.to).toBe('/403')

    const deniedAny = (await captureRedirect(() =>
      requireAnyPermission(['users.view', 'roles.view'])
    )) as { options?: { to?: string } }
    expect(deniedAny?.options?.to).toBe('/403')
  })
})

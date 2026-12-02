import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthContext } from '@/types/api'
import { getMe, login, logout } from '../auth'

const api = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
}))

vi.mock('@/api/client', () => ({
  api,
  mutationHeaderParams: () => ({
    header: {
      'X-Requested-With': 'XMLHttpRequest',
    },
  }),
}))

const authContext: AuthContext = {
  user: {
    m_users_id: 1,
    name: 'Super Admin',
    username: 'superadmin',
    email: 'superadmin@example.com',
    phone: null,
    address: null,
    is_active: true,
    last_login_at: null,
    created_at: '2026-11-20T00:00:00Z',
    updated_at: null,
  },
  permissions: ['dashboard.view'],
  menus: [],
}

function okResponse(): Response {
  return new Response('{}', { status: 200 })
}

describe('auth service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls login, me, and logout endpoints', async () => {
    api.GET.mockResolvedValueOnce({
      data: { success: true, message: 'OK', data: authContext },
      response: okResponse(),
    })

    api.POST.mockResolvedValueOnce({
      data: { success: true, message: 'OK', data: authContext },
      response: okResponse(),
    }).mockResolvedValueOnce({
      data: undefined,
      response: new Response(null, { status: 204 }),
    })

    await expect(getMe()).resolves.toEqual(authContext)
    await expect(
      login({ username: 'superadmin', password: 'secret', remember: false })
    ).resolves.toEqual(authContext)
    await expect(logout()).resolves.toBeUndefined()

    expect(api.GET).toHaveBeenCalledWith('/auth/me')
    expect(api.POST).toHaveBeenNthCalledWith(1, '/auth/login', {
      body: { username: 'superadmin', password: 'secret', remember: false },
      params: { header: { 'X-Requested-With': 'XMLHttpRequest' } },
    })
    expect(api.POST).toHaveBeenNthCalledWith(2, '/auth/logout', {
      params: { header: { 'X-Requested-With': 'XMLHttpRequest' } },
    })
  })
})

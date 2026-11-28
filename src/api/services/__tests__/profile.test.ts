import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from '@/types/api'
import { changePassword, updateProfile } from '../auth'

const api = vi.hoisted(() => ({
  PATCH: vi.fn(),
  PUT: vi.fn(),
}))

vi.mock('@/api/client', () => ({
  api,
  mutationHeaderParams: () => ({
    header: {
      'X-Requested-With': 'XMLHttpRequest',
    },
  }),
}))

const user: User = {
  m_users_id: 1,
  name: 'Super Admin',
  username: 'superadmin',
  email: 'superadmin@example.com',
  phone: null,
  address: null,
  is_active: true,
  last_login_at: null,
  created_at: '2026-11-20T00:00:00Z',
  updated_at: '2026-11-20T00:00:00Z',
}

describe('profile service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('updates profile and changes password through auth endpoints', async () => {
    api.PATCH.mockResolvedValue({
      data: { success: true, message: 'OK', data: user },
      response: new Response('{}', { status: 200 }),
    })
    api.PUT.mockResolvedValue({
      data: undefined,
      response: new Response(null, { status: 204 }),
    })

    await expect(updateProfile({ name: 'Super Admin' })).resolves.toEqual(user)
    await expect(
      changePassword({
        current_password: 'old',
        password: 'Password12345!',
        password_confirmation: 'Password12345!',
      })
    ).resolves.toBeUndefined()

    expect(api.PATCH).toHaveBeenCalledWith('/auth/profile', {
      body: { name: 'Super Admin' },
      params: { header: { 'X-Requested-With': 'XMLHttpRequest' } },
    })
    expect(api.PUT).toHaveBeenCalledWith('/auth/password', {
      body: {
        current_password: 'old',
        password: 'Password12345!',
        password_confirmation: 'Password12345!',
      },
      params: { header: { 'X-Requested-With': 'XMLHttpRequest' } },
    })
  })
})

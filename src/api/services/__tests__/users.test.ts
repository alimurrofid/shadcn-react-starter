import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User, UserDetail } from '@/types/api'
import {
  bulkDeleteUsers,
  createUser,
  deleteUser,
  getUser,
  listUsers,
  updateUser,
} from '../users'

const api = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
  PATCH: vi.fn(),
  DELETE: vi.fn(),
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
  m_users_id: 2,
  name: 'Admin',
  username: 'admin',
  email: 'admin@example.com',
  phone: null,
  address: null,
  is_active: true,
  last_login_at: null,
  created_at: '2026-11-20T00:00:00Z',
  updated_at: '2026-11-20T00:00:00Z',
}

const detail: UserDetail = {
  ...user,
  roles: [{ m_roles_id: 2, code: 'admin', name: 'Admin' }],
  direct_permissions: [],
  effective_permissions: ['dashboard.view'],
}

function okResponse(): Response {
  return new Response('{}', { status: 200 })
}

describe('users service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists users with the shared server-side query contract', async () => {
    api.GET.mockResolvedValue({
      data: {
        success: true,
        message: 'OK',
        data: [user],
        meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
      },
      response: okResponse(),
    })

    const result = await listUsers({
      page: 1,
      per_page: 10,
      search: ' admin ',
      sort: 'name',
      dir: 'asc',
      filters: [{ id: 'is_active', value: true }],
    })

    expect(api.GET).toHaveBeenCalledWith('/users', {
      params: {
        query: {
          page: 1,
          per_page: 10,
          search: 'admin',
          sort: 'name',
          dir: 'asc',
          filters: '[{"id":"is_active","value":true}]',
        },
      },
    })
    expect(result.data).toEqual([user])
  })

  it('gets, creates, updates, deletes, and bulk deletes users', async () => {
    api.GET.mockResolvedValue({
      data: { success: true, message: 'OK', data: detail },
      response: okResponse(),
    })
    api.POST.mockResolvedValueOnce({
      data: { success: true, message: 'OK', data: detail },
      response: okResponse(),
    }).mockResolvedValueOnce({
      data: { success: true, message: 'OK', data: { deleted: 2 } },
      response: okResponse(),
    })
    api.PATCH.mockResolvedValue({
      data: { success: true, message: 'OK', data: detail },
      response: okResponse(),
    })
    api.DELETE.mockResolvedValue({
      data: undefined,
      response: new Response(null, { status: 204 }),
    })

    await expect(getUser(2)).resolves.toEqual(detail)
    await expect(
      createUser({
        name: 'Admin',
        username: 'admin',
        password: 'Password12345!',
      })
    ).resolves.toEqual(detail)
    await expect(updateUser(2, { name: 'Updated Admin' })).resolves.toEqual(
      detail
    )
    await expect(deleteUser(2)).resolves.toBeUndefined()
    await expect(bulkDeleteUsers([2, 3])).resolves.toEqual({ deleted: 2 })

    expect(api.GET).toHaveBeenCalledWith('/users/{id}', {
      params: { path: { id: 2 } },
    })
    expect(api.POST).toHaveBeenNthCalledWith(1, '/users', {
      body: { name: 'Admin', username: 'admin', password: 'Password12345!' },
      params: { header: { 'X-Requested-With': 'XMLHttpRequest' } },
    })
    expect(api.POST).toHaveBeenNthCalledWith(2, '/users/bulk-delete', {
      body: { ids: [2, 3] },
      params: { header: { 'X-Requested-With': 'XMLHttpRequest' } },
    })
    expect(api.PATCH).toHaveBeenCalledWith('/users/{id}', {
      body: { name: 'Updated Admin' },
      params: {
        header: { 'X-Requested-With': 'XMLHttpRequest' },
        path: { id: 2 },
      },
    })
    expect(api.DELETE).toHaveBeenCalledWith('/users/{id}', {
      params: {
        header: { 'X-Requested-With': 'XMLHttpRequest' },
        path: { id: 2 },
      },
    })
  })
})

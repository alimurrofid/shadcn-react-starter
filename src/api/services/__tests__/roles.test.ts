import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Role, RoleDetail } from '@/types/api'
import {
  bulkDeleteRoles,
  createRole,
  deleteRole,
  getRole,
  listAllRoles,
  listRoles,
  updateRole,
} from '../roles'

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

const role: Role = {
  m_roles_id: 3,
  code: 'operator',
  name: 'Operator',
  description: null,
  is_active: true,
  is_super_admin: false,
  permissions_count: 3,
  users_count: 1,
  created_at: '2026-11-20T00:00:00Z',
  updated_at: '2026-11-20T00:00:00Z',
}

const detail: RoleDetail = {
  ...role,
  permissions: [
    { m_permissions_id: 1, code: 'dashboard.view', name: 'View dashboard' },
  ],
}

function okResponse(): Response {
  return new Response('{}', { status: 200 })
}

describe('roles service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists roles and all option pages', async () => {
    api.GET.mockResolvedValueOnce({
      data: {
        success: true,
        message: 'OK',
        data: [role],
        meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
      },
      response: okResponse(),
    })
      .mockResolvedValueOnce({
        data: {
          success: true,
          message: 'OK',
          data: [role],
          meta: { current_page: 1, last_page: 2, per_page: 100, total: 2 },
        },
        response: okResponse(),
      })
      .mockResolvedValueOnce({
        data: {
          success: true,
          message: 'OK',
          data: [{ ...role, m_roles_id: 4, code: 'viewer' }],
          meta: { current_page: 2, last_page: 2, per_page: 100, total: 2 },
        },
        response: okResponse(),
      })

    await expect(
      listRoles({ page: 1, per_page: 10, sort: 'name', dir: 'asc' })
    ).resolves.toMatchObject({
      data: [role],
    })
    await expect(listAllRoles()).resolves.toHaveLength(2)

    expect(api.GET).toHaveBeenNthCalledWith(2, '/roles', {
      params: { query: { page: 1, per_page: 100, sort: 'name', dir: 'asc' } },
    })
    expect(api.GET).toHaveBeenNthCalledWith(3, '/roles', {
      params: { query: { page: 2, per_page: 100, sort: 'name', dir: 'asc' } },
    })
  })

  it('gets, creates, updates, deletes, and bulk deletes roles', async () => {
    api.GET.mockResolvedValue({
      data: { success: true, message: 'OK', data: detail },
      response: okResponse(),
    })
    api.POST.mockResolvedValueOnce({
      data: { success: true, message: 'OK', data: role },
      response: okResponse(),
    }).mockResolvedValueOnce({
      data: { success: true, message: 'OK', data: { deleted: 1 } },
      response: okResponse(),
    })
    api.PATCH.mockResolvedValue({
      data: { success: true, message: 'OK', data: role },
      response: okResponse(),
    })
    api.DELETE.mockResolvedValue({
      data: undefined,
      response: new Response(null, { status: 204 }),
    })

    await expect(getRole(3)).resolves.toEqual(detail)
    await expect(
      createRole({ code: 'operator', name: 'Operator' })
    ).resolves.toEqual(role)
    await expect(updateRole(3, { name: 'Updated Operator' })).resolves.toEqual(
      role
    )
    await expect(deleteRole(3)).resolves.toBeUndefined()
    await expect(bulkDeleteRoles([3])).resolves.toEqual({ deleted: 1 })

    expect(api.GET).toHaveBeenCalledWith('/roles/{id}', {
      params: { path: { id: 3 } },
    })
    expect(api.POST).toHaveBeenNthCalledWith(1, '/roles', {
      body: { code: 'operator', name: 'Operator' },
      params: { header: { 'X-Requested-With': 'XMLHttpRequest' } },
    })
    expect(api.POST).toHaveBeenNthCalledWith(2, '/roles/bulk-delete', {
      body: { ids: [3] },
      params: { header: { 'X-Requested-With': 'XMLHttpRequest' } },
    })
    expect(api.PATCH).toHaveBeenCalledWith('/roles/{id}', {
      body: { name: 'Updated Operator' },
      params: {
        header: { 'X-Requested-With': 'XMLHttpRequest' },
        path: { id: 3 },
      },
    })
  })
})

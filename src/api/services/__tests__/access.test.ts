import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RolePermissionSummary, UserAccess } from '@/types/api'
import {
  listRolePermissions,
  listUserAccess,
  setRolePermissions,
  setUserAccess,
} from '../access'

const api = vi.hoisted(() => ({
  GET: vi.fn(),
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

const roleSummary: RolePermissionSummary = {
  m_roles_id: 2,
  code: 'admin',
  name: 'Admin',
  is_active: true,
  is_super_admin: false,
  permission_ids: [1, 2],
  permissions_count: 2,
  users_count: 1,
}

const userAccess: UserAccess = {
  m_users_id: 2,
  name: 'Admin',
  username: 'admin',
  email: 'admin@example.com',
  is_active: true,
  roles: [{ m_roles_id: 2, code: 'admin', name: 'Admin' }],
  direct_permission_ids: [5],
  effective_permissions: ['dashboard.view'],
}

function okResponse(): Response {
  return new Response('{}', { status: 200 })
}

describe('access service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists role permissions and updates them', async () => {
    api.GET.mockResolvedValue({
      data: { success: true, message: 'OK', data: [roleSummary] },
      response: okResponse(),
    })
    api.PUT.mockResolvedValue({
      data: {
        success: true,
        message: 'OK',
        data: { ...roleSummary, permissions: [] },
      },
      response: okResponse(),
    })

    await expect(listRolePermissions()).resolves.toEqual([roleSummary])
    await expect(setRolePermissions(2, [1, 2])).resolves.toMatchObject({
      m_roles_id: 2,
    })

    expect(api.PUT).toHaveBeenCalledWith('/role-permissions/{roleId}', {
      body: { permissions: [1, 2] },
      params: {
        header: { 'X-Requested-With': 'XMLHttpRequest' },
        path: { roleId: 2 },
      },
    })
  })

  it('lists user access with query params and updates access', async () => {
    api.GET.mockResolvedValue({
      data: {
        success: true,
        message: 'OK',
        data: [userAccess],
        meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
      },
      response: okResponse(),
    })
    api.PUT.mockResolvedValue({
      data: { success: true, message: 'OK', data: userAccess },
      response: okResponse(),
    })

    await expect(
      listUserAccess({ page: 1, per_page: 10, search: 'admin' })
    ).resolves.toMatchObject({
      data: [userAccess],
    })
    await expect(
      setUserAccess(2, { roles: [2], direct_permissions: [5] })
    ).resolves.toEqual(userAccess)

    expect(api.GET).toHaveBeenCalledWith('/user-access', {
      params: { query: { page: 1, per_page: 10, search: 'admin' } },
    })
    expect(api.PUT).toHaveBeenCalledWith('/user-access/{userId}', {
      body: { roles: [2], direct_permissions: [5] },
      params: {
        header: { 'X-Requested-With': 'XMLHttpRequest' },
        path: { userId: 2 },
      },
    })
  })
})

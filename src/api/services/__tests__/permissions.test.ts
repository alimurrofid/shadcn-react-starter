import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Permission } from '@/types/api'
import {
  bulkDeletePermissions,
  createPermission,
  deletePermission,
  listAllPermissions,
  listPermissions,
  updatePermission,
} from '../permissions'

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

const permission: Permission = {
  m_permissions_id: 5,
  code: 'products.create',
  name: 'Menambah produk',
  group_name: 'products',
  description: null,
  is_active: true,
  roles_count: 1,
  users_count: 0,
  created_at: '2026-11-20T00:00:00Z',
  updated_at: '2026-11-20T00:00:00Z',
}

function okResponse(): Response {
  return new Response('{}', { status: 200 })
}

describe('permissions service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists permissions and all option pages', async () => {
    api.GET.mockResolvedValueOnce({
      data: {
        success: true,
        message: 'OK',
        data: [permission],
        meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
      },
      response: okResponse(),
    }).mockResolvedValueOnce({
      data: {
        success: true,
        message: 'OK',
        data: [permission],
        meta: { current_page: 1, last_page: 1, per_page: 100, total: 1 },
      },
      response: okResponse(),
    })

    await expect(
      listPermissions({ page: 1, per_page: 10, sort: 'code', dir: 'asc' })
    ).resolves.toMatchObject({
      data: [permission],
    })
    await expect(listAllPermissions()).resolves.toEqual([permission])

    expect(api.GET).toHaveBeenNthCalledWith(2, '/permissions', {
      params: { query: { page: 1, per_page: 100, sort: 'code', dir: 'asc' } },
    })
  })

  it('creates, updates, deletes, and bulk deletes permissions', async () => {
    api.POST.mockResolvedValueOnce({
      data: { success: true, message: 'OK', data: permission },
      response: okResponse(),
    }).mockResolvedValueOnce({
      data: { success: true, message: 'OK', data: { deleted: 1 } },
      response: okResponse(),
    })
    api.PATCH.mockResolvedValue({
      data: { success: true, message: 'OK', data: permission },
      response: okResponse(),
    })
    api.DELETE.mockResolvedValue({
      data: undefined,
      response: new Response(null, { status: 204 }),
    })

    await expect(
      createPermission({
        code: 'products.create',
        name: 'Menambah produk',
        group_name: 'products',
      })
    ).resolves.toEqual(permission)
    await expect(
      updatePermission(5, { name: 'Tambah produk' })
    ).resolves.toEqual(permission)
    await expect(deletePermission(5)).resolves.toBeUndefined()
    await expect(bulkDeletePermissions([5])).resolves.toEqual({ deleted: 1 })

    expect(api.POST).toHaveBeenNthCalledWith(1, '/permissions', {
      body: {
        code: 'products.create',
        name: 'Menambah produk',
        group_name: 'products',
      },
      params: { header: { 'X-Requested-With': 'XMLHttpRequest' } },
    })
    expect(api.PATCH).toHaveBeenCalledWith('/permissions/{id}', {
      body: { name: 'Tambah produk' },
      params: {
        header: { 'X-Requested-With': 'XMLHttpRequest' },
        path: { id: 5 },
      },
    })
  })
})

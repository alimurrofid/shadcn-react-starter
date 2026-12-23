import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MenuNode } from '@/types/api'
import {
  bulkDeleteMenus,
  createMenu,
  deleteMenu,
  getMenuTree,
  reorderMenus,
  updateMenu,
} from '../menus'

const api = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
  PATCH: vi.fn(),
  PUT: vi.fn(),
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

const menu: MenuNode = {
  m_menus_id: 3,
  code: 'products',
  name: 'Products',
  url: '/products',
  icon: 'Package',
  parent_id: 2,
  sort_order: 1,
  permission_id: 2,
  permission_code: 'products.view',
  is_active: true,
  children: [],
}

function okResponse(): Response {
  return new Response('{}', { status: 200 })
}

describe('menus service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads the tree and performs menu mutations', async () => {
    api.GET.mockResolvedValue({
      data: { success: true, message: 'OK', data: [menu] },
      response: okResponse(),
    })
    api.POST.mockResolvedValueOnce({
      data: { success: true, message: 'OK', data: menu },
      response: okResponse(),
    }).mockResolvedValueOnce({
      data: { success: true, message: 'OK', data: { deleted: 2 } },
      response: okResponse(),
    })
    api.PATCH.mockResolvedValue({
      data: { success: true, message: 'OK', data: menu },
      response: okResponse(),
    })
    api.PUT.mockResolvedValue({
      data: undefined,
      response: new Response(null, { status: 204 }),
    })
    api.DELETE.mockResolvedValue({
      data: undefined,
      response: new Response(null, { status: 204 }),
    })

    await expect(getMenuTree()).resolves.toEqual([menu])
    await expect(
      createMenu({
        code: 'products',
        name: 'Products',
        permission_id: 2,
        sort_order: 2,
      })
    ).resolves.toEqual(menu)
    await expect(updateMenu(3, { name: 'Updated Products' })).resolves.toEqual(
      menu
    )
    await expect(deleteMenu(3)).resolves.toBeUndefined()
    await expect(bulkDeleteMenus([3])).resolves.toEqual({ deleted: 2 })
    await expect(
      reorderMenus([{ id: 3, sort_order: 1 }])
    ).resolves.toBeUndefined()

    expect(api.GET).toHaveBeenCalledWith('/menus/tree', {
      params: { query: { include_inactive: true } },
    })
    expect(api.PUT).toHaveBeenCalledWith('/menus/reorder', {
      body: { items: [{ id: 3, sort_order: 1 }] },
      params: { header: { 'X-Requested-With': 'XMLHttpRequest' } },
    })
  })
})

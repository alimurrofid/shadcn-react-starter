import type {
  BulkDeleteResult,
  CreateMenuRequest,
  MenuNode,
  UpdateMenuRequest,
} from '@/types/api'
import { api, mutationHeaderParams } from '@/api/client'
import { unwrap, unwrapVoid } from '@/api/errors'

export async function getMenuTree(
  includeInactive = true,
  signal?: AbortSignal
): Promise<MenuNode[]> {
  const result = await api.GET('/menus/tree', {
    params: { query: { include_inactive: includeInactive } },
    signal,
  })
  return unwrap(result).data
}

export async function createMenu(
  payload: CreateMenuRequest
): Promise<MenuNode> {
  const result = await api.POST('/menus', {
    body: payload,
    params: mutationHeaderParams(),
  })
  return unwrap(result).data
}

export async function updateMenu(
  id: number,
  payload: UpdateMenuRequest
): Promise<MenuNode> {
  const result = await api.PATCH('/menus/{id}', {
    body: payload,
    params: {
      ...mutationHeaderParams(),
      path: { id },
    },
  })
  return unwrap(result).data
}

export async function deleteMenu(id: number): Promise<void> {
  const result = await api.DELETE('/menus/{id}', {
    params: {
      ...mutationHeaderParams(),
      path: { id },
    },
  })
  unwrapVoid(result)
}

export async function bulkDeleteMenus(
  ids: number[]
): Promise<BulkDeleteResult> {
  const result = await api.POST('/menus/bulk-delete', {
    body: { ids },
    params: mutationHeaderParams(),
  })
  return unwrap(result).data
}

export async function reorderMenus(
  items: Array<{ id: number; sort_order: number }>
): Promise<void> {
  const result = await api.PUT('/menus/reorder', {
    body: { items },
    params: mutationHeaderParams(),
  })
  unwrapVoid(result)
}

import type {
  BulkDeleteResult,
  CreatePermissionRequest,
  DataTableQuery,
  PaginationMeta,
  Permission,
  UpdatePermissionRequest,
} from '@/types/api'
import { api, mutationHeaderParams } from '@/api/client'
import { unwrap, unwrapVoid } from '@/api/errors'
import { buildDataTableQueryParams, fetchAllPages } from './query-params'

interface PermissionListResult {
  data: Permission[]
  meta: PaginationMeta
}

export async function listPermissions(
  query: DataTableQuery,
  signal?: AbortSignal
): Promise<PermissionListResult> {
  const result = await api.GET('/permissions', {
    params: { query: buildDataTableQueryParams(query) },
    signal,
  })
  const envelope = unwrap(result)

  return {
    data: envelope.data,
    meta: envelope.meta,
  }
}

export async function listAllPermissions(
  maxPages = 5,
  signal?: AbortSignal
): Promise<Permission[]> {
  return fetchAllPages(
    (page) =>
      listPermissions(
        { page, per_page: 100, sort: 'code', dir: 'asc' },
        signal
      ),
    maxPages,
    signal
  )
}

export async function createPermission(
  payload: CreatePermissionRequest
): Promise<Permission> {
  const result = await api.POST('/permissions', {
    body: payload,
    params: mutationHeaderParams(),
  })
  return unwrap(result).data
}

export async function updatePermission(
  id: number,
  payload: UpdatePermissionRequest
): Promise<Permission> {
  const result = await api.PATCH('/permissions/{id}', {
    body: payload,
    params: {
      ...mutationHeaderParams(),
      path: { id },
    },
  })
  return unwrap(result).data
}

export async function deletePermission(id: number): Promise<void> {
  const result = await api.DELETE('/permissions/{id}', {
    params: {
      ...mutationHeaderParams(),
      path: { id },
    },
  })
  unwrapVoid(result)
}

export async function bulkDeletePermissions(
  ids: number[]
): Promise<BulkDeleteResult> {
  const result = await api.POST('/permissions/bulk-delete', {
    body: { ids },
    params: mutationHeaderParams(),
  })
  return unwrap(result).data
}

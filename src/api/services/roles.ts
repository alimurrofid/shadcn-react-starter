import type {
  BulkDeleteResult,
  CreateRoleRequest,
  DataTableQuery,
  PaginationMeta,
  Role,
  RoleDetail,
  UpdateRoleRequest,
} from '@/types/api'
import { api, mutationHeaderParams } from '@/api/client'
import { unwrap, unwrapVoid } from '@/api/errors'
import { buildDataTableQueryParams, fetchAllPages } from './query-params'

interface RoleListResult {
  data: Role[]
  meta: PaginationMeta
}

export async function listRoles(
  query: DataTableQuery,
  signal?: AbortSignal
): Promise<RoleListResult> {
  const result = await api.GET('/roles', {
    params: { query: buildDataTableQueryParams(query) },
    signal,
  })
  const envelope = unwrap(result)

  return {
    data: envelope.data,
    meta: envelope.meta,
  }
}

export async function listAllRoles(
  maxPages = 5,
  signal?: AbortSignal
): Promise<Role[]> {
  return fetchAllPages(
    (page) =>
      listRoles({ page, per_page: 100, sort: 'name', dir: 'asc' }, signal),
    maxPages,
    signal
  )
}

export async function getRole(
  id: number,
  signal?: AbortSignal
): Promise<RoleDetail> {
  const result = await api.GET('/roles/{id}', {
    params: { path: { id } },
    signal,
  })
  return unwrap(result).data
}

export async function createRole(payload: CreateRoleRequest): Promise<Role> {
  const result = await api.POST('/roles', {
    body: payload,
    params: mutationHeaderParams(),
  })
  return unwrap(result).data
}

export async function updateRole(
  id: number,
  payload: UpdateRoleRequest
): Promise<Role> {
  const result = await api.PATCH('/roles/{id}', {
    body: payload,
    params: {
      ...mutationHeaderParams(),
      path: { id },
    },
  })
  return unwrap(result).data
}

export async function deleteRole(id: number): Promise<void> {
  const result = await api.DELETE('/roles/{id}', {
    params: {
      ...mutationHeaderParams(),
      path: { id },
    },
  })
  unwrapVoid(result)
}

export async function bulkDeleteRoles(
  ids: number[]
): Promise<BulkDeleteResult> {
  const result = await api.POST('/roles/bulk-delete', {
    body: { ids },
    params: mutationHeaderParams(),
  })
  return unwrap(result).data
}

import type {
  DataTableQuery,
  PaginationMeta,
  RolePermissionDetail,
  RolePermissionSummary,
  SetUserAccessRequest,
  UserAccess,
} from '@/types/api'
import { api, mutationHeaderParams } from '@/api/client'
import { unwrap } from '@/api/errors'
import { buildDataTableQueryParams } from './query-params'

interface UserAccessListResult {
  data: UserAccess[]
  meta: PaginationMeta
}

export async function listRolePermissions(
  signal?: AbortSignal
): Promise<RolePermissionSummary[]> {
  const result = await api.GET('/role-permissions', { signal })
  return unwrap(result).data
}

export async function setRolePermissions(
  roleId: number,
  permissions: number[]
): Promise<RolePermissionDetail> {
  const result = await api.PUT('/role-permissions/{roleId}', {
    body: { permissions },
    params: {
      ...mutationHeaderParams(),
      path: { roleId },
    },
  })
  return unwrap(result).data
}

export async function listRolePermissionsTable(
  query: DataTableQuery,
  signal?: AbortSignal
): Promise<{ data: RolePermissionSummary[]; meta: PaginationMeta }> {
  const result = await api.GET('/role-permissions/list', {
    params: { query: buildDataTableQueryParams(query) },
    signal,
  })
  const envelope = unwrap(result)

  return {
    data: envelope.data,
    meta: envelope.meta,
  }
}

export async function listUserAccess(
  query: DataTableQuery,
  signal?: AbortSignal
): Promise<UserAccessListResult> {
  const result = await api.GET('/user-access', {
    params: { query: buildDataTableQueryParams(query) },
    signal,
  })
  const envelope = unwrap(result)

  return {
    data: envelope.data,
    meta: envelope.meta,
  }
}

export async function setUserAccess(
  userId: number,
  payload: SetUserAccessRequest
): Promise<UserAccess> {
  const result = await api.PUT('/user-access/{userId}', {
    body: payload,
    params: {
      ...mutationHeaderParams(),
      path: { userId },
    },
  })
  return unwrap(result).data
}

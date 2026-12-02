import type {
  BulkDeleteResult,
  CreateUserRequest,
  DataTableQuery,
  PaginationMeta,
  UpdateUserRequest,
  User,
  UserDetail,
} from '@/types/api'
import { api, mutationHeaderParams } from '@/api/client'
import { unwrap, unwrapVoid } from '@/api/errors'
import { buildDataTableQueryParams } from './query-params'

interface UserListResult {
  data: User[]
  meta: PaginationMeta
}

export async function listUsers(
  query: DataTableQuery,
  signal?: AbortSignal
): Promise<UserListResult> {
  const result = await api.GET('/users', {
    params: { query: buildDataTableQueryParams(query) },
    signal,
  })
  const envelope = unwrap(result)

  return {
    data: envelope.data,
    meta: envelope.meta,
  }
}

export async function getUser(
  id: number,
  signal?: AbortSignal
): Promise<UserDetail> {
  const result = await api.GET('/users/{id}', {
    params: { path: { id } },
    signal,
  })
  return unwrap(result).data
}

export async function createUser(
  payload: CreateUserRequest
): Promise<UserDetail> {
  const result = await api.POST('/users', {
    body: payload,
    params: mutationHeaderParams(),
  })
  return unwrap(result).data
}

export async function updateUser(
  id: number,
  payload: UpdateUserRequest
): Promise<UserDetail> {
  const result = await api.PATCH('/users/{id}', {
    body: payload,
    params: {
      ...mutationHeaderParams(),
      path: { id },
    },
  })
  return unwrap(result).data
}

export async function deleteUser(id: number): Promise<void> {
  const result = await api.DELETE('/users/{id}', {
    params: {
      ...mutationHeaderParams(),
      path: { id },
    },
  })
  unwrapVoid(result)
}

export async function bulkDeleteUsers(
  ids: number[]
): Promise<BulkDeleteResult> {
  const result = await api.POST('/users/bulk-delete', {
    body: { ids },
    params: mutationHeaderParams(),
  })
  return unwrap(result).data
}

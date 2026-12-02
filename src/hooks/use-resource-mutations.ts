import { useCallback } from 'react'
import {
  type QueryKey,
  type UseMutationResult,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import type { BulkDeleteResult } from '@/types/api'

interface ResourceMutationMessages {
  created?: string
  updated?: string
  deleted?: string
  bulkDeleted?: (count: number) => string
}

export interface ResourceMutationOptions<
  TData,
  TCreate,
  TUpdate,
  TId extends number,
> {
  create: (payload: TCreate) => Promise<TData>
  update: (id: TId, payload: TUpdate) => Promise<TData>
  remove: (id: TId) => Promise<void>
  bulkRemove: (ids: TId[]) => Promise<BulkDeleteResult>
  invalidateKeys: readonly QueryKey[]
  messages: ResourceMutationMessages
  /**
   * Runs after cache invalidation, for example to refresh the auth context
   * when mutations affect the sidebar menu tree.
   */
  afterInvalidate?: () => Promise<void> | void
}

interface UpdateMutationVariables<TUpdate, TId extends number> {
  id: TId
  payload: TUpdate
}

export interface ResourceMutations<
  TData,
  TCreate,
  TUpdate,
  TId extends number,
> {
  create: UseMutationResult<TData, unknown, TCreate>
  update: UseMutationResult<
    TData,
    unknown,
    UpdateMutationVariables<TUpdate, TId>
  >
  remove: UseMutationResult<void, unknown, TId>
  bulkRemove: UseMutationResult<BulkDeleteResult, unknown, TId[]>
}

/**
 * Shared mutation lifecycle for resource modules.
 *
 * - Success toasts and cache invalidation live in one place.
 * - Errors are intentionally re-thrown so forms can map `422` field errors and
 *   pages can decide whether to show a toast or an inline error.
 */
export function useResourceMutations<
  TData,
  TCreate,
  TUpdate,
  TId extends number = number,
>({
  create,
  update,
  remove,
  bulkRemove,
  invalidateKeys,
  messages,
  afterInvalidate,
}: ResourceMutationOptions<TData, TCreate, TUpdate, TId>): ResourceMutations<
  TData,
  TCreate,
  TUpdate,
  TId
> {
  const queryClient = useQueryClient()

  const invalidate = useCallback(async () => {
    await Promise.all(
      invalidateKeys.map((queryKey) =>
        queryClient.invalidateQueries({ queryKey })
      )
    )
    await afterInvalidate?.()
  }, [afterInvalidate, invalidateKeys, queryClient])

  const createMutation = useMutation({
    mutationFn: (payload: TCreate) => create(payload),
    onSuccess: async () => {
      if (messages.created) toast.success(messages.created)
      await invalidate()
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: UpdateMutationVariables<TUpdate, TId>) =>
      update(id, payload),
    onSuccess: async () => {
      if (messages.updated) toast.success(messages.updated)
      await invalidate()
    },
  })

  const removeMutation = useMutation({
    mutationFn: (id: TId) => remove(id),
    onSuccess: async () => {
      if (messages.deleted) toast.success(messages.deleted)
      await invalidate()
    },
  })

  const bulkRemoveMutation = useMutation({
    mutationFn: (ids: TId[]) => bulkRemove(ids),
    onSuccess: async (result) => {
      if (messages.bulkDeleted) {
        toast.success(messages.bulkDeleted(result.deleted))
      }
      await invalidate()
    },
  })

  return {
    create: createMutation,
    update: updateMutation,
    remove: removeMutation,
    bulkRemove: bulkRemoveMutation,
  }
}

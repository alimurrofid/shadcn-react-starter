import { useCallback, useState } from 'react'
import type { UseMutationResult } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { BulkDeleteResult } from '@/types/api'
import { handleServerError } from '@/lib/handle-server-error'

interface SelectableTable {
  resetRowSelection: () => void
}

export interface UseDeleteResourceOptions<TItem, TId extends number> {
  mutation: UseMutationResult<void, unknown, TId>
  getTargetId: (item: TItem) => TId
  onDeleted?: (deletedCount: number) => void | Promise<void>
}

/**
 * Encapsulates the "confirm single delete" workflow shared by CRUD pages.
 * The mutation owns toasts and invalidation; this hook owns dialog state and
 * error reporting.
 */
export function useDeleteResource<TItem, TId extends number>({
  mutation,
  getTargetId,
  onDeleted,
}: UseDeleteResourceOptions<TItem, TId>) {
  const [target, setTarget] = useState<TItem | null>(null)

  const open = useCallback((item: TItem) => {
    setTarget(item)
  }, [])

  const close = useCallback(() => {
    setTarget(null)
  }, [])

  const confirm = useCallback(async () => {
    if (!target) return

    try {
      await mutation.mutateAsync(getTargetId(target))
      setTarget(null)
      await onDeleted?.(1)
    } catch (error) {
      handleServerError(error)
    }
  }, [getTargetId, mutation, onDeleted, target])

  return {
    target,
    isPending: mutation.isPending,
    open,
    close,
    confirm,
  }
}

export interface UseBulkDeleteResourceOptions<TId extends number> {
  mutation: UseMutationResult<BulkDeleteResult, unknown, TId[]>
  validate?: (ids: TId[]) => string | null
  onDeleted?: (deletedCount: number) => void | Promise<void>
}

/**
 * Encapsulates bulk selection, confirmation, and deletion for data tables.
 */
export function useBulkDeleteResource<TId extends number>({
  mutation,
  validate,
  onDeleted,
}: UseBulkDeleteResourceOptions<TId>) {
  const [ids, setIds] = useState<TId[]>([])
  const [table, setTable] = useState<SelectableTable | null>(null)

  const open = useCallback(
    (selectedTable: SelectableTable, selectedIds: TId[]) => {
      if (selectedIds.length === 0) return

      const validationError = validate?.(selectedIds)
      if (validationError) {
        toast.error(validationError)
        return
      }

      setTable(selectedTable)
      setIds(selectedIds)
    },
    [validate]
  )

  const close = useCallback(() => {
    setIds([])
    setTable(null)
  }, [])

  const confirm = useCallback(async () => {
    if (ids.length === 0) return

    try {
      const result = await mutation.mutateAsync(ids)
      const deletedCount = result?.deleted ?? ids.length
      setIds([])
      table?.resetRowSelection()
      setTable(null)
      await onDeleted?.(deletedCount)
    } catch (error) {
      handleServerError(error)
    }
  }, [ids, mutation, onDeleted, table])

  return {
    ids,
    count: ids.length,
    isPending: mutation.isPending,
    open,
    close,
    confirm,
  }
}

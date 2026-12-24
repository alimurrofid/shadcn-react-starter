import {
  type DragEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { MenuNode } from '@/types/api'
import { createDragGhost } from '@/lib/drag-ghost'
import { cn } from '@/lib/utils'
import type { DataTableInstance, DataTableRow } from '@/components/data-table'
import { useReorderMenus } from './use-menu-mutations'

export interface FlatMenuItem extends MenuNode {
  parent_name?: string
  level: number
}

function buildFlatMenus(
  nodes: readonly MenuNode[],
  parentName?: string,
  level = 0
): FlatMenuItem[] {
  return nodes.flatMap((node) => [
    {
      ...node,
      parent_name: parentName,
      level,
    },
    ...buildFlatMenus(node.children ?? [], node.name, level + 1),
  ])
}

function countSubtreeLength(
  list: readonly FlatMenuItem[],
  startIndex: number
): number {
  const baseLevel = list[startIndex]?.level
  if (baseLevel === undefined) return 0
  let count = 1
  for (let index = startIndex + 1; index < list.length; index += 1) {
    if ((list[index]?.level ?? -1) > baseLevel) {
      count += 1
    } else {
      break
    }
  }
  return count
}

/**
 * Moves a sibling menu item together with its entire subtree (at any nesting depth).
 */
export function reorderFlatMenus(
  rows: readonly FlatMenuItem[],
  draggedItem: FlatMenuItem,
  targetItem: FlatMenuItem
): FlatMenuItem[] | null {
  const sourceParent = draggedItem.parent_id ?? null
  const targetParent = targetItem.parent_id ?? null

  if (
    sourceParent !== targetParent ||
    draggedItem.m_menus_id === targetItem.m_menus_id
  ) {
    return null
  }

  const list = [...rows]
  const fromIndex = list.findIndex(
    (item) => item.m_menus_id === draggedItem.m_menus_id
  )
  const originalTargetIndex = list.findIndex(
    (item) => item.m_menus_id === targetItem.m_menus_id
  )
  if (fromIndex === -1 || originalTargetIndex === -1) return null

  const movedLength = countSubtreeLength(list, fromIndex)
  const movedBlock = list.splice(fromIndex, movedLength)

  let toIndex = list.findIndex(
    (item) => item.m_menus_id === targetItem.m_menus_id
  )
  if (toIndex === -1) return null

  if (fromIndex < originalTargetIndex) {
    toIndex += countSubtreeLength(list, toIndex)
  }

  list.splice(toIndex, 0, ...movedBlock)
  return list
}

export function isOrderingDisabled(
  table: DataTableInstance<FlatMenuItem>
): boolean {
  const { sorting, columnFilters, globalFilter } = table.store.state
  return sorting.length > 0 || columnFilters.length > 0 || Boolean(globalFilter)
}

/**
 * Owns menu drag-and-drop ordering, optimistic local order, and persistence.
 */
export function useMenuOrdering(
  menus: readonly MenuNode[],
  canUpdate: boolean
) {
  const reorderMutation = useReorderMenus()
  const initialRows = useMemo(() => buildFlatMenus(menus), [menus])

  const [reorderedRows, setReorderedRows] = useState<{
    base: FlatMenuItem[]
    rows: FlatMenuItem[]
  } | null>(null)
  const [draggedItem, setDraggedItem] = useState<FlatMenuItem | null>(null)
  const [dragOverItem, setDragOverItem] = useState<FlatMenuItem | null>(null)

  const localRows =
    reorderedRows && reorderedRows.base === initialRows
      ? reorderedRows.rows
      : initialRows

  const hasOrderChanged =
    reorderedRows !== null &&
    reorderedRows.base === initialRows &&
    localRows.some(
      (item, index) => item.m_menus_id !== initialRows[index]?.m_menus_id
    )

  useEffect(() => {
    return () => {
      document.body.classList.remove('cursor-grabbing')
    }
  }, [])

  const handleDragEnd = useCallback(() => {
    setDraggedItem(null)
    setDragOverItem(null)
    document.body.classList.remove('cursor-grabbing')
  }, [])

  const handleDragStart = useCallback(
    (item: FlatMenuItem, event: DragEvent<HTMLButtonElement>) => {
      if (!canUpdate) return
      setDraggedItem(item)
      setDragOverItem(null)
      document.body.classList.add('cursor-grabbing')
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', String(item.m_menus_id))
        const ghost = createDragGhost(item.name, 'row')
        document.body.appendChild(ghost)
        event.dataTransfer.setDragImage(ghost, 20, 18)
        requestAnimationFrame(() => {
          ghost.remove()
        })
      }
    },
    [canUpdate]
  )

  const handleDrop = useCallback(
    (targetItem: FlatMenuItem) => {
      if (!draggedItem) return

      const list = reorderFlatMenus(localRows, draggedItem, targetItem)
      if (!list) {
        handleDragEnd()
        return
      }

      const hasChanges =
        initialRows.length === list.length &&
        list.some(
          (item, index) => item.m_menus_id !== initialRows[index]?.m_menus_id
        )
      setReorderedRows(hasChanges ? { base: initialRows, rows: list } : null)
      handleDragEnd()
    },
    [draggedItem, handleDragEnd, initialRows, localRows]
  )

  const handleResetOrder = useCallback(() => {
    setReorderedRows(null)
    handleDragEnd()
  }, [handleDragEnd])

  const handleSubmitOrder = useCallback(async () => {
    if (reorderMutation.isPending || !hasOrderChanged) return

    const groups: Array<Array<{ id: number; sort_order: number }>> = []
    const roots = localRows.filter((item) => item.level === 0)
    if (roots.length > 0) {
      groups.push(
        roots.map((item, index) => ({
          id: item.m_menus_id,
          sort_order: index + 1,
        }))
      )
    }

    const childrenByParent = new Map<number, FlatMenuItem[]>()
    for (const child of localRows.filter((item) => item.level > 0)) {
      if (child.parent_id === null || child.parent_id === undefined) continue
      const group = childrenByParent.get(child.parent_id) ?? []
      group.push(child)
      childrenByParent.set(child.parent_id, group)
    }

    for (const group of childrenByParent.values()) {
      groups.push(
        group.map((child, index) => ({
          id: child.m_menus_id,
          sort_order: index + 1,
        }))
      )
    }

    try {
      await reorderMutation.mutateAsync(groups)
      setReorderedRows(null)
    } catch {
      // The mutation hook reports the error toast.
    }
  }, [hasOrderChanged, localRows, reorderMutation])

  const getRowProps = useCallback(
    (
      row: DataTableRow<FlatMenuItem>,
      table: DataTableInstance<FlatMenuItem>
    ) => {
      if (isOrderingDisabled(table)) {
        return { className: 'transition-colors duration-150' }
      }

      const isTarget =
        dragOverItem?.m_menus_id === row.original.m_menus_id &&
        draggedItem?.m_menus_id !== row.original.m_menus_id
      const isSource = draggedItem?.m_menus_id === row.original.m_menus_id

      return {
        className: cn(
          'transition-colors duration-150',
          draggedItem && 'cursor-grabbing',
          isSource && 'bg-muted/40 opacity-40',
          isTarget && 'bg-primary/10'
        ),
        onDragOver: (event: DragEvent<HTMLTableRowElement>) => {
          if (!draggedItem) return
          event.preventDefault()
          event.dataTransfer.dropEffect = 'move'

          const sourceParent = draggedItem.parent_id ?? null
          const targetParent = row.original.parent_id ?? null
          setDragOverItem(
            sourceParent === targetParent &&
              draggedItem.m_menus_id !== row.original.m_menus_id
              ? row.original
              : null
          )
        },
        onDragLeave: () => {
          if (dragOverItem?.m_menus_id === row.original.m_menus_id) {
            setDragOverItem(null)
          }
        },
        onDrop: (event: DragEvent<HTMLTableRowElement>) => {
          event.preventDefault()
          handleDrop(row.original)
        },
      }
    },
    [dragOverItem?.m_menus_id, draggedItem, handleDrop]
  )

  return {
    rows: localRows,
    initialRows,
    hasOrderChanged,
    isSavingOrder: reorderMutation.isPending,
    draggedItem,
    handleDragStart,
    handleDragEnd,
    handleResetOrder,
    handleSubmitOrder,
    getRowProps,
  }
}

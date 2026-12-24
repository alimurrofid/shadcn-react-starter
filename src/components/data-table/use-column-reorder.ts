import {
  type DragEvent,
  type RefObject,
  useCallback,
  useEffect,
  useState,
} from 'react'
import type { RowData } from '@tanstack/react-table'
import { createDragGhost } from '@/lib/drag-ghost'
import { type DataTableInstance, isReorderableTableColumn } from './table'

export function useColumnReorder<TData extends RowData>(
  table: DataTableInstance<TData>,
  tableContainerRef: RefObject<HTMLDivElement | null>
) {
  const [draggedColId, setDraggedColId] = useState<string | null>(null)
  const [dragOverColId, setDragOverColId] = useState<string | null>(null)
  const [dragOverPosition, setDragOverPosition] = useState<
    'left' | 'right' | null
  >(null)

  useEffect(() => {
    return () => {
      document.body.classList.remove('cursor-grabbing')
    }
  }, [])

  const getColumnLabel = useCallback(
    (colId: string): string => {
      const cell = tableContainerRef.current?.querySelector<HTMLElement>(
        `th[data-col-id="${colId}"]`
      )
      if (cell) {
        const titleEl = cell.querySelector<HTMLElement>(
          '.truncate, [data-slot="column-title"], span'
        )
        if (titleEl?.textContent?.trim()) return titleEl.textContent.trim()

        const cleanText = cell.textContent?.split('\n')[0]?.trim()
        if (cleanText) return cleanText
      }
      return colId
        .replace(/[-_]/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    },
    [tableContainerRef]
  )

  const onColDragStart = useCallback(
    (event: DragEvent<HTMLTableCellElement>, colId: string) => {
      const target = event.target as HTMLElement | null
      if (target?.closest('[data-column-resizer]')) {
        event.preventDefault()
        return
      }
      if (!isReorderableTableColumn(colId)) return

      setDraggedColId(colId)
      document.body.classList.add('cursor-grabbing')
      if (event.dataTransfer) {
        event.dataTransfer.setData('text/plain', colId)
        event.dataTransfer.effectAllowed = 'move'
        const ghost = createDragGhost(getColumnLabel(colId), 'column')
        document.body.appendChild(ghost)
        event.dataTransfer.setDragImage(ghost, 20, 16)
        requestAnimationFrame(() => {
          ghost.remove()
        })
      }
    },
    [getColumnLabel]
  )

  const onTableContainerDragOver = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      if (!draggedColId) return
      event.preventDefault()
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
    },
    [draggedColId]
  )

  const onColDragOver = useCallback(
    (event: DragEvent<HTMLTableCellElement>, targetColId: string) => {
      event.preventDefault()
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'

      if (!draggedColId || draggedColId === targetColId) {
        setDragOverColId(null)
        setDragOverPosition(null)
        return
      }
      if (!isReorderableTableColumn(targetColId)) return

      const rect = event.currentTarget.getBoundingClientRect()
      const midpoint = rect.left + rect.width / 2
      setDragOverPosition(event.clientX < midpoint ? 'left' : 'right')
      setDragOverColId(targetColId)
    },
    [draggedColId]
  )

  const onColDragLeave = useCallback(() => {
    setDragOverColId(null)
    setDragOverPosition(null)
  }, [])

  const onColDragEnd = useCallback(() => {
    setDraggedColId(null)
    setDragOverColId(null)
    setDragOverPosition(null)
    document.body.classList.remove('cursor-grabbing')
  }, [])

  const onColDrop = useCallback(
    (targetColId: string) => {
      if (
        !draggedColId ||
        draggedColId === targetColId ||
        !isReorderableTableColumn(targetColId)
      ) {
        onColDragEnd()
        return
      }

      const currentOrder = table
        .getVisibleLeafColumns()
        .map((column) => column.id)
      const fromIndex = currentOrder.indexOf(draggedColId)
      let toIndex = currentOrder.indexOf(targetColId)

      if (fromIndex !== -1 && toIndex !== -1) {
        const newOrder = [...currentOrder]
        const [moved] = newOrder.splice(fromIndex, 1)
        if (dragOverPosition === 'right' && toIndex < fromIndex) toIndex += 1
        else if (dragOverPosition === 'left' && toIndex > fromIndex) {
          toIndex -= 1
        }
        if (moved) {
          newOrder.splice(toIndex, 0, moved)
          table.setColumnOrder(newOrder)
        }
      }

      onColDragEnd()
    },
    [dragOverPosition, draggedColId, onColDragEnd, table]
  )

  const resetColumnOrder = useCallback(() => {
    table.resetColumnOrder()
  }, [table])

  return {
    draggedColId,
    dragOverColId,
    dragOverPosition,
    onColDragStart,
    onTableContainerDragOver,
    onColDragOver,
    onColDragLeave,
    onColDragEnd,
    onColDrop,
    resetColumnOrder,
  }
}

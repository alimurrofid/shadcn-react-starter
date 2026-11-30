import {
  type MouseEvent,
  type RefObject,
  type TouchEvent,
  useCallback,
  useEffect,
  useState,
} from 'react'
import type { RowData } from '@tanstack/react-table'
import {
  type DataTableHeader,
  type DataTableInstance,
  isReorderableTableColumn,
} from './table'

function measureColumnWidth(
  container: HTMLElement,
  columnId: string
): number | null {
  const cells = container.querySelectorAll<HTMLElement>(
    `[data-col-id="${columnId}"]`
  )
  if (!cells.length) return null

  let maxWidth = 0
  cells.forEach((cell) => {
    const contentEl = cell.firstElementChild as HTMLElement | null
    const width = contentEl ? contentEl.scrollWidth + 36 : cell.scrollWidth + 24
    if (width > maxWidth) maxWidth = width
  })

  return Math.max(80, Math.min(600, Math.ceil(maxWidth)))
}

export function useColumnResize<TData extends RowData>(
  table: DataTableInstance<TData>,
  tableContainerRef: RefObject<HTMLDivElement | null>,
  isDraggingColumn: boolean
) {
  const [isResizingCol, setIsResizingCol] = useState(false)
  const [isMousePressed, setIsMousePressed] = useState(false)
  const [hasManuallyResized, setHasManuallyResized] = useState(false)

  const onResizerMouseEnter = useCallback(() => {
    if (!isDraggingColumn) setIsResizingCol(true)
  }, [isDraggingColumn])

  const onResizerMouseLeave = useCallback(() => {
    if (!isMousePressed) setIsResizingCol(false)
  }, [isMousePressed])

  const initColumnSizesIfEmpty = useCallback(() => {
    const container = tableContainerRef.current
    if (!container) return

    const thElements = container.querySelectorAll<HTMLElement>(
      'thead tr:first-child th[data-col-id]'
    )
    if (!thElements.length) return

    const currentSizing: Record<string, number> = {}
    thElements.forEach((th) => {
      const colId = th.getAttribute('data-col-id')
      if (!colId) return
      const rect = th.getBoundingClientRect()
      if (rect.width > 0) {
        currentSizing[colId] = Math.round(rect.width)
      }
    })

    table.setColumnSizing((prev) => ({
      ...currentSizing,
      ...prev,
    }))
  }, [table, tableContainerRef])

  const onResizerMouseDown = useCallback(
    (
      event: MouseEvent<HTMLDivElement>,
      header: DataTableHeader<TData, unknown>
    ) => {
      event.preventDefault()
      event.stopPropagation()
      setHasManuallyResized(true)
      initColumnSizesIfEmpty()
      setIsResizingCol(true)
      setIsMousePressed(true)
      header.getResizeHandler()(event)
    },
    [initColumnSizesIfEmpty]
  )

  const onResizerTouchStart = useCallback(
    (
      event: TouchEvent<HTMLDivElement>,
      header: DataTableHeader<TData, unknown>
    ) => {
      event.preventDefault()
      event.stopPropagation()
      setHasManuallyResized(true)
      initColumnSizesIfEmpty()
      setIsResizingCol(true)
      setIsMousePressed(true)
      header.getResizeHandler()(event)
    },
    [initColumnSizesIfEmpty]
  )

  const autosizeColumn = useCallback(
    (columnId: string) => {
      const container = tableContainerRef.current
      if (!container) return

      const width = measureColumnWidth(container, columnId)
      if (width === null) return

      setHasManuallyResized(true)
      table.setColumnSizing((prev) => ({
        ...prev,
        [columnId]: width,
      }))
    },
    [table, tableContainerRef]
  )

  const autosizeAllColumns = useCallback(() => {
    const container = tableContainerRef.current
    if (!container) return

    const newSizing: Record<string, number> = {}
    table.getVisibleLeafColumns().forEach((column) => {
      if (!isReorderableTableColumn(column.id)) return
      const width = measureColumnWidth(container, column.id)
      if (width !== null) newSizing[column.id] = width
    })

    setHasManuallyResized(true)
    table.setColumnSizing((prev) => ({
      ...prev,
      ...newSizing,
    }))
  }, [table, tableContainerRef])

  const resetColumnSizing = useCallback(() => {
    setHasManuallyResized(false)
    table.resetColumnSizing()
  }, [table])

  useEffect(() => {
    const handlePointerEnd = () => {
      setIsMousePressed(false)
      setIsResizingCol(false)
    }
    window.addEventListener('mouseup', handlePointerEnd)
    window.addEventListener('touchend', handlePointerEnd)
    return () => {
      window.removeEventListener('mouseup', handlePointerEnd)
      window.removeEventListener('touchend', handlePointerEnd)
    }
  }, [])

  return {
    isResizingCol,
    hasManuallyResized,
    onResizerMouseEnter,
    onResizerMouseLeave,
    onResizerMouseDown,
    onResizerTouchStart,
    autosizeColumn,
    autosizeAllColumns,
    resetColumnSizing,
  }
}

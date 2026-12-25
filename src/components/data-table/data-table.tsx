import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import {
  type ColumnFiltersState,
  type PaginationState,
  type RowData,
  type SortingState,
  flexRender,
} from '@tanstack/react-table'
import { FolderOpen } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DEFAULT_PAGE_SIZE } from '@/constants/app'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { DataTablePagination } from './pagination'
import {
  type DataTableColumn,
  type DataTableColumnDef,
  DataTableContext,
  type DataTableInstance,
  type DataTableRow,
  type DataTableServerControl,
  type DataTableServerPagination,
  isReorderableTableColumn,
  useDataTable,
} from './table'
import {
  DataTableFilterRow,
  type DataTableFilterRowHandle,
} from './table-filter-row'
import { useColumnReorder } from './use-column-reorder'
import { useColumnResize } from './use-column-resize'

const SKELETON_ROW_COUNT = 8
const SKELETON_WIDTHS = ['w-3/4', 'w-1/2', 'w-2/3', 'w-1/3', 'w-3/5']

interface DataTableProps<TData extends RowData> {
  columns: DataTableColumnDef<TData, unknown>[]
  data: TData[]
  loading?: boolean
  fetching?: boolean
  paginated?: boolean
  enableColumnFilters?: boolean
  serverPagination?: DataTableServerPagination
  serverSorting?: DataTableServerControl<SortingState>
  serverFiltering?: DataTableServerControl<ColumnFiltersState>
  serverGlobalFilter?: DataTableServerControl<string>
  toolbar?: (table: DataTableInstance<TData>) => ReactNode
  bulkActions?: (table: DataTableInstance<TData>) => ReactNode
  empty?: (table: DataTableInstance<TData>) => ReactNode
  rowProps?: (
    row: DataTableRow<TData>,
    table: DataTableInstance<TData>
  ) => React.HTMLAttributes<HTMLTableRowElement>
  getRowId?: (row: TData, index: number) => string
  className?: string
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  loading = false,
  fetching = false,
  paginated = true,
  enableColumnFilters = true,
  serverPagination,
  serverSorting,
  serverFiltering,
  serverGlobalFilter,
  toolbar,
  bulkActions,
  empty,
  rowProps,
  getRowId,
  className,
}: DataTableProps<TData>) {
  const { t } = useTranslation('table')
  const tableContainerRef = useRef<HTMLDivElement>(null)
  const filterRowRef = useRef<DataTableFilterRowHandle>(null)

  const [clientPagination, setClientPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: DEFAULT_PAGE_SIZE,
  })
  const [clientSorting, setClientSorting] = useState<SortingState>([])
  const [clientFilters, setClientFilters] = useState<ColumnFiltersState>([])
  const [clientGlobalFilter, setClientGlobalFilter] = useState('')

  const controlledPagination: PaginationState = serverPagination
    ? {
        pageIndex: serverPagination.pageIndex,
        pageSize: serverPagination.pageSize,
      }
    : clientPagination

  const table = useDataTable<TData>({
    columns,
    data,
    paginated,
    ...(getRowId ? { getRowId } : {}),
    manualPagination: Boolean(serverPagination),
    manualSorting: Boolean(serverSorting),
    manualFiltering: Boolean(serverFiltering || serverGlobalFilter),
    rowCount: serverPagination?.total,
    state: {
      pagination: controlledPagination,
      sorting: serverSorting ? serverSorting.value : clientSorting,
      columnFilters: serverFiltering ? serverFiltering.value : clientFilters,
      globalFilter: serverGlobalFilter
        ? serverGlobalFilter.value
        : clientGlobalFilter,
    },
    onPaginationChange: (updater) => {
      if (serverPagination) {
        const next =
          typeof updater === 'function'
            ? updater({
                pageIndex: serverPagination.pageIndex,
                pageSize: serverPagination.pageSize,
              })
            : updater
        if (next.pageSize !== serverPagination.pageSize) {
          serverPagination.onPageSizeChange(next.pageSize)
        } else if (next.pageIndex !== serverPagination.pageIndex) {
          serverPagination.onPageChange(next.pageIndex + 1)
        }
        return
      }
      setClientPagination((prev) =>
        typeof updater === 'function' ? updater(prev) : updater
      )
    },
    onSortingChange: (updater) => {
      if (serverSorting) {
        serverSorting.onChange(updater)
        return
      }
      setClientSorting((prev) =>
        typeof updater === 'function' ? updater(prev) : updater
      )
    },
    onColumnFiltersChange: (updater) => {
      if (serverFiltering) {
        serverFiltering.onChange(updater)
        return
      }
      setClientFilters((prev) =>
        typeof updater === 'function' ? updater(prev) : updater
      )
    },
    onGlobalFilterChange: (updater) => {
      if (serverGlobalFilter) {
        serverGlobalFilter.onChange(updater)
        return
      }
      setClientGlobalFilter((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater
        return typeof next === 'string' ? next : ''
      })
    },
  })

  const {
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
  } = useColumnReorder(table, tableContainerRef)

  const isDraggingColumn = draggedColId !== null

  const {
    isResizingCol,
    hasManuallyResized,
    onResizerMouseEnter,
    onResizerMouseLeave,
    onResizerMouseDown,
    onResizerTouchStart,
    autosizeColumn,
    autosizeAllColumns,
    resetColumnSizing,
  } = useColumnResize(table, tableContainerRef, isDraggingColumn)

  const defaultSorting = serverSorting?.defaultValue
  const contextValue = useMemo(
    () => ({
      autosizeColumn,
      autosizeAllColumns,
      resetColumnSizing,
      resetColumnOrder,
      resetColumnFilters: () => filterRowRef.current?.resetColumnFilters(),
      defaultSorting,
    }),
    [
      autosizeAllColumns,
      autosizeColumn,
      defaultSorting,
      resetColumnOrder,
      resetColumnSizing,
    ]
  )

  const getCommonPinningStyles = useCallback(
    (column: DataTableColumn<TData, unknown>): CSSProperties => {
      const isPinned = column.getIsPinned()
      const isFixed = !isReorderableTableColumn(column.id)
      const size = column.getSize()

      if (!hasManuallyResized && !isFixed) {
        return {
          left:
            isPinned === 'start' ? `${column.getStart('start')}px` : undefined,
          right: isPinned === 'end' ? `${column.getAfter('end')}px` : undefined,
          position: isPinned ? 'sticky' : 'relative',
          zIndex: isPinned ? 1 : 0,
        }
      }

      return {
        left:
          isPinned === 'start' ? `${column.getStart('start')}px` : undefined,
        right: isPinned === 'end' ? `${column.getAfter('end')}px` : undefined,
        position: isPinned ? 'sticky' : 'relative',
        width: `${size}px`,
        minWidth: `${size}px`,
        maxWidth: isFixed ? `${size}px` : undefined,
        zIndex: isPinned ? 1 : 0,
      }
    },
    [hasManuallyResized]
  )

  const visibleLeafColumns = table.getVisibleLeafColumns()
  const rows = table.getRowModel().rows

  return (
    <DataTableContext.Provider value={contextValue}>
      <div className={cn('space-y-4', className)}>
        {toolbar?.(table)}

        <div className='relative'>
          {fetching && !loading && (
            <div
              className='absolute inset-0 z-20 flex items-start justify-center rounded-md bg-background/60 pt-16'
              aria-hidden='true'
            >
              <Spinner className='size-6' />
            </div>
          )}

          <div
            ref={tableContainerRef}
            className={cn(
              'overflow-x-auto rounded-md border',
              draggedColId && 'cursor-grabbing'
            )}
            onDragOver={onTableContainerDragOver}
          >
            <Table
              className={
                hasManuallyResized ? 'min-w-full table-fixed' : 'w-full'
              }
              style={
                hasManuallyResized
                  ? { width: `${table.getTotalSize()}px` }
                  : undefined
              }
              aria-busy={loading || fetching || undefined}
            >
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => {
                      const meta = header.column.columnDef.meta
                      const isReorderable = isReorderableTableColumn(
                        header.column.id
                      )
                      return (
                        <TableHead
                          key={header.id}
                          data-col-id={header.column.id}
                          style={getCommonPinningStyles(header.column)}
                          className={cn(
                            'group relative transition-colors select-none',
                            draggedColId
                              ? 'cursor-grabbing'
                              : isReorderable && 'cursor-grab',
                            header.column.getIsPinned() && 'bg-background',
                            dragOverColId === header.column.id &&
                              dragOverPosition === 'left' &&
                              'border-l-2 border-l-primary',
                            dragOverColId === header.column.id &&
                              dragOverPosition === 'right' &&
                              'border-r-2 border-r-primary',
                            draggedColId === header.column.id && 'opacity-40',
                            meta?.headerClass || meta?.className
                          )}
                          draggable={isReorderable && !isResizingCol}
                          onDragStart={(event) =>
                            onColDragStart(event, header.column.id)
                          }
                          onDragOver={(event) =>
                            onColDragOver(event, header.column.id)
                          }
                          onDragLeave={onColDragLeave}
                          onDragEnd={onColDragEnd}
                          onDrop={() => onColDrop(header.column.id)}
                        >
                          {!header.isPlaceholder &&
                            flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}

                          {header.column.getCanResize() && (
                            // Column resizing is a pointer gesture; keyboard users
                            // can use the reset/autosize controls in the toolbar.
                            // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
                            <div
                              data-column-resizer
                              role='separator'
                              aria-orientation='vertical'
                              aria-label={t('resize.tooltip')}
                              tabIndex={-1}
                              draggable={false}
                              className='group/resizer absolute top-0 -right-2 z-20 flex h-full w-4 cursor-col-resize touch-none items-center justify-center select-none'
                              title={t('resize.tooltip')}
                              onMouseEnter={onResizerMouseEnter}
                              onMouseLeave={onResizerMouseLeave}
                              onMouseDown={(event) =>
                                onResizerMouseDown(event, header)
                              }
                              onTouchStart={(event) =>
                                onResizerTouchStart(event, header)
                              }
                              onDragStart={(event) => {
                                event.stopPropagation()
                                event.preventDefault()
                              }}
                              onDoubleClick={(event) => {
                                event.stopPropagation()
                                autosizeColumn(header.column.id)
                              }}
                            >
                              <div
                                className={cn(
                                  'h-4 w-0.5 rounded-full transition-all duration-150',
                                  header.column.getIsResizing()
                                    ? 'h-full bg-primary'
                                    : 'bg-border/80 group-hover/resizer:h-full group-hover/resizer:bg-primary'
                                )}
                              />
                            </div>
                          )}
                        </TableHead>
                      )
                    })}
                  </TableRow>
                ))}

                {enableColumnFilters && (
                  <DataTableFilterRow
                    table={table}
                    getCommonPinningStyles={getCommonPinningStyles}
                    rowRef={filterRowRef}
                  />
                )}
              </TableHeader>

              {loading ? (
                <TableBody aria-hidden='true'>
                  {Array.from({ length: SKELETON_ROW_COUNT }, (_, rowIdx) => (
                    <TableRow
                      key={`skeleton-${rowIdx}`}
                      className='hover:bg-transparent'
                    >
                      {visibleLeafColumns.map((column, colIdx) => (
                        <TableCell
                          key={column.id}
                          data-col-id={column.id}
                          style={getCommonPinningStyles(column)}
                          className={
                            column.getIsPinned() ? 'bg-background' : undefined
                          }
                        >
                          <Skeleton
                            className={cn(
                              'h-4',
                              SKELETON_WIDTHS[
                                (rowIdx + colIdx) % SKELETON_WIDTHS.length
                              ]
                            )}
                          />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              ) : (
                <TableBody>
                  {rows.length > 0 ? (
                    rows.map((row) => {
                      const extraRowProps = rowProps?.(row, table)
                      return (
                        <TableRow
                          key={row.id}
                          data-state={
                            row.getIsSelected() ? 'selected' : undefined
                          }
                          {...extraRowProps}
                        >
                          {row.getVisibleCells().map((cell) => {
                            const meta = cell.column.columnDef.meta
                            return (
                              <TableCell
                                key={cell.id}
                                data-col-id={cell.column.id}
                                style={getCommonPinningStyles(cell.column)}
                                className={cn(
                                  cell.column.getIsPinned() && 'bg-background',
                                  meta?.cellClass ||
                                    meta?.tdClassName ||
                                    meta?.className
                                )}
                              >
                                {flexRender(
                                  cell.column.columnDef.cell,
                                  cell.getContext()
                                )}
                              </TableCell>
                            )
                          })}
                        </TableRow>
                      )
                    })
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={Math.max(1, visibleLeafColumns.length)}
                        className='h-24 text-center'
                      >
                        <Empty>
                          {empty ? (
                            empty(table)
                          ) : (
                            <EmptyHeader>
                              <EmptyMedia variant='icon'>
                                <FolderOpen />
                              </EmptyMedia>
                              <EmptyTitle>{t('empty.title')}</EmptyTitle>
                              <EmptyDescription>
                                {t('empty.description')}
                              </EmptyDescription>
                            </EmptyHeader>
                          )}
                        </Empty>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              )}
            </Table>
          </div>
        </div>

        {paginated && !loading && table.getRowCount() > 0 && (
          <DataTablePagination table={table} />
        )}

        {bulkActions?.(table)}
      </div>
    </DataTableContext.Provider>
  )
}

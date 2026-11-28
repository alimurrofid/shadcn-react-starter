import { type ComponentType, createContext, useContext } from 'react'
import {
  type RowData,
  type TableOptions,
  type Updater,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { operatorFilterFn } from '@/lib/table-filters'
import { DEFAULT_PAGE_SIZE } from '@/constants/app'

const FIXED_TABLE_COLUMN_IDS = new Set([
  'select',
  'radio-select',
  'order',
  'actions',
])

export function isReorderableTableColumn(columnId: string): boolean {
  return !FIXED_TABLE_COLUMN_IDS.has(columnId)
}

export interface DataTableServerControl<TValue> {
  value: TValue
  onChange: (updater: Updater<TValue>) => void
}

export interface DataTableServerPagination {
  pageIndex: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

export interface DataTableFacetedFilterOption {
  label: string
  value: string
  icon?: ComponentType<{ className?: string }>
}

export interface DataTableFacetedFilterConfig {
  column: string
  title: string
  options: DataTableFacetedFilterOption[]
}

interface DataTableContextValue {
  autosizeColumn: (columnId: string) => void
  autosizeAllColumns: () => void
  resetColumnSizing: () => void
  resetColumnOrder: () => void
  resetColumnFilters: () => void
}

export const DataTableContext = createContext<DataTableContextValue | null>(
  null
)

export function useDataTableContext(): DataTableContextValue | null {
  return useContext(DataTableContext)
}

const ENTITY_ID_KEYS = [
  'm_products_id',
  'm_users_id',
  'm_roles_id',
  'm_permissions_id',
  'm_menus_id',
  'id',
] as const

function getDefaultRowId<TData>(row: TData, index: number): string {
  if (row && typeof row === 'object') {
    const record = row as Record<string, unknown>
    for (const key of ENTITY_ID_KEYS) {
      const value = record[key]
      if (typeof value === 'number' || typeof value === 'string') {
        return String(value)
      }
    }
  }
  return String(index)
}

interface UseDataTableOptions<TData extends RowData> extends Omit<
  TableOptions<TData>,
  'getCoreRowModel' | 'filterFns'
> {
  paginated?: boolean
}

export function useDataTable<TData extends RowData>({
  paginated = true,
  manualPagination = false,
  manualSorting = false,
  manualFiltering = false,
  initialState,
  ...rest
}: UseDataTableOptions<TData>) {
  // eslint-disable-next-line react-hooks/incompatible-library
  return useReactTable<TData>({
    getRowId: getDefaultRowId,
    enableRowSelection: true,
    enableColumnResizing: true,
    columnResizeMode: 'onChange',
    enableSortingRemoval: false,
    globalFilterFn: 'includesString',
    manualPagination,
    manualSorting,
    manualFiltering,
    ...rest,
    defaultColumn: {
      filterFn: 'operator' as never,
      ...rest.defaultColumn,
    },
    filterFns: {
      operator: operatorFilterFn,
    },
    initialState: {
      pagination: {
        pageIndex: 0,
        pageSize: DEFAULT_PAGE_SIZE,
      },
      ...initialState,
    },
    getCoreRowModel: getCoreRowModel(),
    ...(manualFiltering
      ? {}
      : {
          getFilteredRowModel: getFilteredRowModel(),
          getFacetedRowModel: getFacetedRowModel(),
          getFacetedUniqueValues: getFacetedUniqueValues(),
        }),
    ...(manualSorting ? {} : { getSortedRowModel: getSortedRowModel() }),
    ...(paginated && !manualPagination
      ? { getPaginationRowModel: getPaginationRowModel() }
      : {}),
  })
}

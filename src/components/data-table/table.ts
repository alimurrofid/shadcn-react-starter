import { type ComponentType, createContext, useContext } from 'react'
import {
  type Column,
  type ColumnDef,
  type Header,
  type Row,
  type RowData,
  type SortingState,
  type Table,
  type Updater,
  columnFacetingFeature,
  columnFilteringFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  createTableHook,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
} from '@tanstack/react-table'
import { operatorFilterFn, smartGlobalFilterFn } from '@/lib/table-filters'
import { DEFAULT_PAGE_SIZE } from '@/constants/app'

const dataTableFeatures = tableFeatures({
  columnFacetingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  columnFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  columnOrderingFeature,
  columnPinningFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
  rowSelectionFeature,
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  filterFns: {
    includesString: filterFn_includesString,
    operator: operatorFilterFn,
    smartGlobal: smartGlobalFilterFn,
  },
})

type DataTableFeatures = typeof dataTableFeatures
export type DataTableInstance<TData extends RowData> = Table<
  DataTableFeatures,
  TData
>
export type DataTableColumn<TData extends RowData, TValue = unknown> = Column<
  DataTableFeatures,
  TData,
  TValue
>
export type DataTableColumnDef<
  TData extends RowData,
  TValue = unknown,
> = ColumnDef<DataTableFeatures, TData, TValue>
export type DataTableRow<TData extends RowData> = Row<DataTableFeatures, TData>
export type DataTableHeader<TData extends RowData, TValue = unknown> = Header<
  DataTableFeatures,
  TData,
  TValue
>

const dataTableHook = createTableHook({
  features: dataTableFeatures,
  enableRowSelection: true,
})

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
  defaultValue?: TValue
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
  defaultSorting?: SortingState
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

type UseDataTableOptions<TData extends RowData> = Parameters<
  typeof dataTableHook.useAppTable<TData>
>[0] & {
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
  return dataTableHook.useAppTable<TData>({
    getRowId: getDefaultRowId,
    enableRowSelection: true,
    enableColumnResizing: true,
    columnResizeMode: 'onChange',
    enableSortingRemoval: false,
    globalFilterFn: 'smartGlobal',
    manualPagination: !paginated || manualPagination,
    manualSorting,
    manualFiltering,
    ...rest,
    defaultColumn: {
      filterFn: 'operator',
      ...rest.defaultColumn,
    },
    initialState: {
      pagination: {
        pageIndex: 0,
        pageSize: DEFAULT_PAGE_SIZE,
      },
      ...initialState,
    },
  })
}

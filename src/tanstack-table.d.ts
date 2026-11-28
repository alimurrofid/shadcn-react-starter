import '@tanstack/react-table'
import type { DataTableColumnFilterType } from '@/lib/table-filters'

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    className?: string
    headerClass?: string
    cellClass?: string
    tdClassName?: string
    thClassName?: string
    label?: string
    filterType?: DataTableColumnFilterType
  }
}

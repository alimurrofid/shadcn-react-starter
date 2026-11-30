import type { RowData, TableFeatures } from '@tanstack/react-table'
import type { DataTableColumnFilterType } from '@/lib/table-filters'

declare module '@tanstack/react-table' {
  /* eslint-disable @typescript-eslint/no-unused-vars */
  interface ColumnMeta<
    TFeatures extends TableFeatures,
    TData extends RowData,
    TValue,
  > {
    /* eslint-enable @typescript-eslint/no-unused-vars */
    className?: string
    headerClass?: string
    cellClass?: string
    tdClassName?: string
    thClassName?: string
    label?: string
    filterType?: DataTableColumnFilterType
  }
}

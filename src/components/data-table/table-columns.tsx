import type { ColumnDef, RowData } from '@tanstack/react-table'
import { SelectAllHeader, SelectRowCell } from './select-checkbox'

export function createSelectColumn<TData extends RowData>(): ColumnDef<
  TData,
  unknown
> {
  return {
    id: 'select',
    size: 36,
    minSize: 36,
    maxSize: 36,
    enableResizing: false,
    enableSorting: false,
    enableHiding: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    header: ({ table }) => (
      <SelectAllHeader
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onToggle={(value) => table.toggleAllPageRowsSelected(value)}
      />
    ),
    cell: ({ row }) => (
      <SelectRowCell
        checked={row.getIsSelected()}
        onToggle={(value) => row.toggleSelected(value)}
      />
    ),
  }
}

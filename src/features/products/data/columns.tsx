import type { TFunction } from 'i18next'
import type { ColumnDef } from '@tanstack/react-table'
import type { Product } from '@/types/api'
import { formatCurrency, formatNumber } from '@/lib/formatters'
import { Badge } from '@/components/ui/badge'
import {
  DataTableColumnHeader,
  DataTableRowActions,
  createSelectColumn,
} from '@/components/data-table'

interface ProductColumnActions {
  t: TFunction<['products', 'common']>
  canUpdate: boolean
  canDelete: boolean
  onView: (product: Product) => void
  onEdit: (product: Product) => void
  onDelete: (product: Product) => void
}

export function createProductColumns({
  t,
  canUpdate,
  canDelete,
  onView,
  onEdit,
  onDelete,
}: ProductColumnActions): ColumnDef<Product, unknown>[] {
  return [
    createSelectColumn<Product>(),
    {
      accessorKey: 'code',
      meta: { label: t('products:columns.code'), filterType: 'text' },
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('products:columns.code')}
        />
      ),
      cell: ({ row }) => (
        <span className='font-mono text-xs font-medium'>
          {row.original.code}
        </span>
      ),
    },
    {
      accessorKey: 'name',
      meta: { label: t('products:columns.name'), filterType: 'text' },
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('products:columns.name')}
        />
      ),
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.name}</span>
      ),
    },
    {
      accessorKey: 'brand',
      meta: { label: t('products:columns.brand'), filterType: 'text' },
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('products:columns.brand')}
        />
      ),
      cell: ({ row }) => row.original.brand ?? '-',
    },
    {
      accessorKey: 'category',
      meta: { label: t('products:columns.category'), filterType: 'text' },
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('products:columns.category')}
        />
      ),
      cell: ({ row }) => row.original.category ?? '-',
    },
    {
      accessorKey: 'unit',
      meta: { label: t('products:columns.unit'), filterType: 'text' },
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('products:columns.unit')}
        />
      ),
      cell: ({ row }) => row.original.unit ?? '-',
    },
    {
      accessorKey: 'price',
      meta: {
        label: t('products:columns.price'),
        filterType: 'number',
        className: 'text-right',
      },
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('products:columns.price')}
          className='justify-end'
        />
      ),
      cell: ({ row }) => (
        <span className='tabular-nums'>
          {formatCurrency(row.original.price)}
        </span>
      ),
    },
    {
      accessorKey: 'stock',
      meta: {
        label: t('products:columns.stock'),
        filterType: 'number',
        className: 'text-right',
      },
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('products:columns.stock')}
          className='justify-end'
        />
      ),
      cell: ({ row }) => (
        <span className='tabular-nums'>{formatNumber(row.original.stock)}</span>
      ),
    },
    {
      accessorKey: 'is_active',
      meta: { label: t('products:columns.status'), filterType: 'boolean' },
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('products:columns.status')}
        />
      ),
      cell: ({ row }) => (
        <Badge variant={row.original.is_active ? 'default' : 'secondary'}>
          {row.original.is_active
            ? t('common:status.active')
            : t('common:status.inactive')}
        </Badge>
      ),
    },
    {
      id: 'actions',
      enableHiding: false,
      enableSorting: false,
      enableColumnFilter: false,
      enableGlobalFilter: false,
      enablePinning: false,
      enableResizing: false,
      size: 128,
      header: () => (
        <div className='text-right'>{t('common:actions.actions')}</div>
      ),
      cell: ({ row }) => (
        <DataTableRowActions
          canUpdate={canUpdate}
          canDelete={canDelete}
          onView={() => onView(row.original)}
          onEdit={() => onEdit(row.original)}
          onDelete={() => onDelete(row.original)}
        />
      ),
    },
  ]
}

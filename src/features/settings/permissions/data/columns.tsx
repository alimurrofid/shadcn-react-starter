import type { TFunction } from 'i18next'
import type { ColumnDef } from '@tanstack/react-table'
import type { Permission } from '@/types/api'
import { Badge } from '@/components/ui/badge'
import {
  DataTableColumnHeader,
  DataTableRowActions,
  createSelectColumn,
} from '@/components/data-table'

interface CreatePermissionColumnsOptions {
  t: TFunction<['settings', 'common']>
  canUpdate: boolean
  canDelete: boolean
  onView: (permission: Permission) => void
  onEdit: (permission: Permission) => void
  onDelete: (permission: Permission) => void
}

export function createPermissionColumns({
  t,
  canUpdate,
  canDelete,
  onView,
  onEdit,
  onDelete,
}: CreatePermissionColumnsOptions): ColumnDef<Permission, unknown>[] {
  return [
    createSelectColumn<Permission>(),
    {
      id: 'code',
      accessorKey: 'code',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:permissions.columns.code')}
        />
      ),
      cell: ({ row }) => (
        <span className='font-mono text-xs'>{row.original.code}</span>
      ),
    },
    {
      id: 'name',
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:permissions.columns.name')}
        />
      ),
      cell: ({ row }) => <div className='font-medium'>{row.original.name}</div>,
    },
    {
      id: 'group_name',
      accessorKey: 'group_name',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:permissions.columns.groupName')}
        />
      ),
      cell: ({ row }) =>
        row.original.group_name ? (
          <Badge variant='outline' className='font-mono text-xs font-normal'>
            {row.original.group_name}
          </Badge>
        ) : (
          <span className='text-muted-foreground'>-</span>
        ),
    },
    {
      id: 'description',
      accessorKey: 'description',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:permissions.columns.description')}
        />
      ),
      cell: ({ row }) => (
        <span className='text-muted-foreground'>
          {row.original.description || '-'}
        </span>
      ),
    },
    {
      id: 'is_active',
      meta: { filterType: 'boolean' },
      accessorFn: (row) => (row.is_active ? 'true' : 'false'),
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:permissions.columns.status')}
        />
      ),
      cell: ({ row }) => (
        <Badge
          variant={row.original.is_active ? 'default' : 'secondary'}
          className={
            row.original.is_active
              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300'
              : ''
          }
        >
          {row.original.is_active
            ? t('settings:permissions.columns.active')
            : t('settings:permissions.columns.inactive')}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: () => (
        <div className='text-right'>
          {t('settings:permissions.columns.actions')}
        </div>
      ),
      enableColumnFilter: false,
      enableGlobalFilter: false,
      enablePinning: false,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
      size: 128,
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

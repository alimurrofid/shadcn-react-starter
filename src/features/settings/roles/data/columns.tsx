import type { TFunction } from 'i18next'
import type { ColumnDef } from '@tanstack/react-table'
import type { Role } from '@/types/api'
import { Badge } from '@/components/ui/badge'
import {
  DataTableColumnHeader,
  DataTableRowActions,
  createSelectColumn,
} from '@/components/data-table'

interface CreateRoleColumnsOptions {
  t: TFunction<['settings', 'common']>
  canUpdate: boolean
  canDelete: boolean
  onView: (role: Role) => void
  onEdit: (role: Role) => void
  onDelete: (role: Role) => void
}

export function createRoleColumns({
  t,
  canUpdate,
  canDelete,
  onView,
  onEdit,
  onDelete,
}: CreateRoleColumnsOptions): ColumnDef<Role, unknown>[] {
  return [
    createSelectColumn<Role>(),
    {
      id: 'code',
      accessorKey: 'code',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:roles.columns.code')}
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
          title={t('settings:roles.columns.name')}
        />
      ),
      cell: ({ row }) => (
        <div className='flex items-center gap-2 font-medium'>
          <span>{row.original.name}</span>
          {row.original.is_super_admin && (
            <Badge variant='outline' className='text-[11px] font-normal'>
              {t('settings:roles.columns.superAdmin')}
            </Badge>
          )}
        </div>
      ),
    },
    {
      id: 'description',
      accessorKey: 'description',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:roles.columns.description')}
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
          title={t('settings:roles.columns.status')}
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
            ? t('settings:roles.columns.active')
            : t('settings:roles.columns.inactive')}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: () => (
        <div className='text-right'>{t('settings:roles.columns.actions')}</div>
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
          canDelete={canDelete && !row.original.is_super_admin}
          onView={() => onView(row.original)}
          onEdit={() => onEdit(row.original)}
          onDelete={() => onDelete(row.original)}
        />
      ),
    },
  ]
}

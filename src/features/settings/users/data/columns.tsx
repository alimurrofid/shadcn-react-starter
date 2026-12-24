import type { TFunction } from 'i18next'
import type { User } from '@/types/api'
import { formatDateTime } from '@/lib/formatters'
import { Badge } from '@/components/ui/badge'
import {
  DataTableColumnHeader,
  type DataTableColumnDef,
  DataTableRowActions,
  createSelectColumn,
} from '@/components/data-table'

interface CreateUserColumnsOptions {
  t: TFunction<['settings', 'common']>
  canUpdate: boolean
  canDelete: boolean
  currentUserId?: number | null
  onView: (user: User) => void
  onEdit: (user: User) => void
  onDelete: (user: User) => void
}

export function createUserColumns({
  t,
  canUpdate,
  canDelete,
  currentUserId,
  onView,
  onEdit,
  onDelete,
}: CreateUserColumnsOptions): DataTableColumnDef<User, unknown>[] {
  return [
    createSelectColumn<User>(),
    {
      id: 'name',
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:users.columns.name')}
        />
      ),
      cell: ({ row }) => (
        <div className='font-medium'>{row.original.name || '-'}</div>
      ),
    },
    {
      id: 'username',
      accessorKey: 'username',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:users.columns.username')}
        />
      ),
      cell: ({ row }) => (
        <span className='font-mono text-xs'>{row.original.username}</span>
      ),
    },
    {
      id: 'email',
      accessorKey: 'email',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:users.columns.email')}
        />
      ),
      cell: ({ row }) => (
        <span className='text-muted-foreground'>
          {row.original.email || '-'}
        </span>
      ),
    },
    {
      id: 'phone',
      accessorKey: 'phone',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:users.columns.phone')}
        />
      ),
      cell: ({ row }) => (
        <span className='text-muted-foreground'>
          {row.original.phone || '-'}
        </span>
      ),
    },
    {
      id: 'is_active',
      meta: { filterType: 'boolean' },
      accessorKey: 'is_active',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:users.columns.status')}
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
            ? t('settings:users.columns.active')
            : t('settings:users.columns.inactive')}
        </Badge>
      ),
    },
    {
      id: 'last_login_at',
      accessorKey: 'last_login_at',
      // Backend requires date filter operators for timestamp columns.
      enableColumnFilter: false,
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:users.columns.lastLogin')}
        />
      ),
      cell: ({ row }) => (
        <span className='text-xs text-muted-foreground'>
          {formatDateTime(row.original.last_login_at)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: () => (
        <div className='text-right'>{t('settings:users.columns.actions')}</div>
      ),
      enableColumnFilter: false,
      enableGlobalFilter: false,
      enablePinning: false,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
      size: 128,
      cell: ({ row }) => {
        const isSelf =
          currentUserId !== null &&
          currentUserId !== undefined &&
          row.original.m_users_id === currentUserId
        return (
          <DataTableRowActions
            canUpdate={canUpdate}
            canDelete={canDelete && !isSelf}
            onView={() => onView(row.original)}
            onEdit={() => onEdit(row.original)}
            onDelete={() => onDelete(row.original)}
          />
        )
      },
    },
  ]
}

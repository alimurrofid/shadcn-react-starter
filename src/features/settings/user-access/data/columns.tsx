import type { TFunction } from 'i18next'
import type { ColumnDef } from '@tanstack/react-table'
import { KeyRound, ShieldCheck } from 'lucide-react'
import type { UserAccess } from '@/types/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataTableColumnHeader } from '@/components/data-table'

interface CreateUserAccessColumnsOptions {
  t: TFunction<'settings'>
  canUpdate: boolean
  onManageRoles: (userAccess: UserAccess) => void
  onManagePermissions: (userAccess: UserAccess) => void
}

export function createUserAccessColumns({
  t,
  canUpdate,
  onManageRoles,
  onManagePermissions,
}: CreateUserAccessColumnsOptions): ColumnDef<UserAccess, unknown>[] {
  return [
    {
      id: 'name',
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('userAccess.columns.name')}
        />
      ),
      cell: ({ row }) => (
        <div className='text-sm font-medium text-foreground'>
          {row.original.name || '-'}
        </div>
      ),
    },
    {
      id: 'username',
      accessorKey: 'username',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('userAccess.columns.username')}
        />
      ),
      cell: ({ row }) => (
        <span className='text-sm text-muted-foreground'>
          {row.original.username || '-'}
        </span>
      ),
    },
    {
      id: 'roles',
      accessorFn: (row) => row.roles.map((role) => role.name).join(', '),
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('userAccess.columns.roles')}
        />
      ),
      cell: ({ row }) => {
        if (row.original.roles.length === 0) {
          return <span className='text-sm text-muted-foreground'>-</span>
        }
        return (
          <div className='flex flex-wrap gap-1'>
            {row.original.roles.map((role) => (
              <Badge
                key={role.m_roles_id}
                variant='secondary'
                className='text-xs font-normal'
              >
                {role.name}
              </Badge>
            ))}
          </div>
        )
      },
    },
    {
      id: 'direct_permissions',
      accessorFn: (row) => row.direct_permission_ids.length,
      meta: { filterType: 'number' },
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('userAccess.columns.directPermissions')}
        />
      ),
      cell: ({ row }) => {
        const count = row.original.direct_permission_ids.length
        if (count === 0) {
          return <span className='text-sm text-muted-foreground'>-</span>
        }
        return (
          <Badge
            variant='outline'
            className='border-amber-200 bg-amber-50 text-xs font-normal text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300'
          >
            {t('userAccess.directBadge', { count })}
          </Badge>
        )
      },
    },
    {
      id: 'actions',
      header: () => (
        <div className='text-right'>{t('userAccess.columns.actions')}</div>
      ),
      enableSorting: false,
      enableHiding: false,
      enableColumnFilter: false,
      enableGlobalFilter: false,
      enablePinning: false,
      enableResizing: false,
      size: 100,
      cell: ({ row }) => (
        <div className='flex items-center justify-end gap-1'>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            className='size-8 text-indigo-600 hover:bg-indigo-100 hover:text-indigo-700 disabled:opacity-40 dark:text-indigo-400 dark:hover:bg-indigo-950 dark:hover:text-indigo-300'
            disabled={!canUpdate}
            title={t('userAccess.manageRolesAction')}
            aria-label={t('userAccess.manageRolesAction')}
            onClick={() => onManageRoles(row.original)}
          >
            <ShieldCheck className='size-4' />
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            className='size-8 text-amber-600 hover:bg-amber-100 hover:text-amber-700 disabled:opacity-40 dark:text-amber-400 dark:hover:bg-amber-950 dark:hover:text-amber-300'
            disabled={!canUpdate}
            title={t('userAccess.managePermissionsAction')}
            aria-label={t('userAccess.managePermissionsAction')}
            onClick={() => onManagePermissions(row.original)}
          >
            <KeyRound className='size-4' />
          </Button>
        </div>
      ),
    },
  ]
}

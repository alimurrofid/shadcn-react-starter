import type { TFunction } from 'i18next'
import type { ColumnDef } from '@tanstack/react-table'
import { Pencil } from 'lucide-react'
import type { RolePermissionSummary } from '@/types/api'
import { Button } from '@/components/ui/button'
import { DataTableColumnHeader } from '@/components/data-table'

interface CreateRolePermissionColumnsOptions {
  t: TFunction<'settings'>
  canUpdate: boolean
  onView: (role: RolePermissionSummary) => void
  onEdit: (role: RolePermissionSummary) => void
}

export function createRolePermissionColumns({
  t,
  canUpdate,
  onView,
  onEdit,
}: CreateRolePermissionColumnsOptions): ColumnDef<
  RolePermissionSummary,
  unknown
>[] {
  return [
    {
      id: 'name',
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('rolePermissions.columns.roleName')}
        />
      ),
      cell: ({ row }) => (
        <div className='text-sm font-medium text-foreground'>
          {row.original.name || '-'}
        </div>
      ),
    },
    {
      id: 'permissions_count',
      accessorKey: 'permissions_count',
      meta: { filterType: 'number' },
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('rolePermissions.columns.permissionsCount')}
        />
      ),
      cell: ({ row }) => {
        const count = row.original.permissions_count
        if (count === 0) {
          return <span className='text-sm text-muted-foreground'>-</span>
        }
        return (
          <Button
            type='button'
            variant='outline'
            size='sm'
            className='h-7 rounded-md border-blue-200 bg-blue-50/50 px-2.5 text-xs font-normal text-blue-700 transition-colors hover:bg-blue-100 hover:text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-900/50'
            onClick={() => onView(row.original)}
          >
            {t('rolePermissions.assignedCount', { count })}
          </Button>
        )
      },
    },
    {
      id: 'actions',
      header: () => (
        <div className='text-right'>{t('rolePermissions.columns.actions')}</div>
      ),
      enableSorting: false,
      enableHiding: false,
      enableColumnFilter: false,
      enableGlobalFilter: false,
      enablePinning: false,
      enableResizing: false,
      size: 100,
      cell: ({ row }) => {
        const isSuperAdmin = row.original.is_super_admin
        const disabled = !canUpdate || isSuperAdmin
        const actionTitle = isSuperAdmin
          ? t('rolePermissions.superAdminLocked')
          : t('rolePermissions.editAction')

        return (
          <div className='flex items-center justify-end'>
            <Button
              type='button'
              variant='ghost'
              size='icon'
              className='size-8 text-amber-600 transition-colors hover:bg-amber-100 hover:text-amber-700 disabled:opacity-40 dark:text-amber-400 dark:hover:bg-amber-950 dark:hover:text-amber-300'
              disabled={disabled}
              aria-label={t('rolePermissions.editAction')}
              title={actionTitle}
              onClick={() => onEdit(row.original)}
            >
              <Pencil className='size-4' />
            </Button>
          </div>
        )
      },
    },
  ]
}

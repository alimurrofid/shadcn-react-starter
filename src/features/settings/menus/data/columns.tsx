import type { TFunction } from 'i18next'
import { GripVertical } from 'lucide-react'
import { getNavigationIcon } from '@/lib/navigation-icons'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  type DataTableColumnDef,
  DataTableColumnHeader,
  DataTableRowActions,
  createSelectColumn,
} from '@/components/data-table'
import {
  type FlatMenuItem,
  isOrderingDisabled,
} from '../hooks/use-menu-ordering'

interface MenuColumnActions {
  t: TFunction<['settings', 'common']>
  canUpdate: boolean
  canDelete: boolean
  onView: (menu: FlatMenuItem) => void
  onEdit: (menu: FlatMenuItem) => void
  onDelete: (menu: FlatMenuItem) => void
  onDragStart: (
    menu: FlatMenuItem,
    event: React.DragEvent<HTMLButtonElement>
  ) => void
  onDragEnd: () => void
}

export function createMenuColumns({
  t,
  canUpdate,
  canDelete,
  onView,
  onEdit,
  onDelete,
  onDragStart,
  onDragEnd,
}: MenuColumnActions): DataTableColumnDef<FlatMenuItem, unknown>[] {
  return [
    createSelectColumn<FlatMenuItem>(),
    {
      id: 'order',
      size: 32,
      minSize: 32,
      maxSize: 32,
      header: () => null,
      enableSorting: false,
      enableHiding: false,
      enableColumnFilter: false,
      enableGlobalFilter: false,
      enableResizing: false,
      cell: ({ row, table }) => {
        const orderingDisabled = isOrderingDisabled(table)
        return (
          <Button
            type='button'
            variant='ghost'
            size='icon'
            draggable={canUpdate && !orderingDisabled}
            className={cn(
              'size-7 text-muted-foreground select-none hover:bg-muted hover:text-foreground',
              orderingDisabled
                ? 'cursor-not-allowed opacity-40'
                : 'cursor-grab active:cursor-grabbing'
            )}
            title={
              orderingDisabled
                ? t('settings:menus.dragDisabledTitle')
                : t('settings:menus.dragEnabledTitle')
            }
            aria-label={t('settings:menus.columns.order')}
            onDragStart={(event) => onDragStart(row.original, event)}
            onDragEnd={onDragEnd}
          >
            <GripVertical className='size-3.5' />
          </Button>
        )
      },
    },
    {
      id: 'name',
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:menus.columns.name')}
        />
      ),
      cell: ({ row }) => {
        const Icon = getNavigationIcon(row.original.icon)
        const level = row.original.level
        const isChild = level > 0
        return (
          <div
            className={cn(
              'flex items-center gap-2 text-sm',
              isChild
                ? 'border-l-2 border-muted pl-3 text-muted-foreground'
                : 'font-medium text-foreground'
            )}
            style={isChild ? { marginLeft: `${level * 1.5}rem` } : undefined}
          >
            <Icon className='size-4 shrink-0 text-muted-foreground' />
            <span>{row.original.name || '-'}</span>
          </div>
        )
      },
    },
    {
      id: 'url',
      accessorKey: 'url',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:menus.columns.url')}
        />
      ),
      cell: ({ row }) =>
        row.original.url ? (
          <span className='font-mono text-xs text-muted-foreground'>
            {row.original.url}
          </span>
        ) : (
          <Badge variant='secondary' className='text-xs font-normal'>
            {t('settings:menus.groupBadge')}
          </Badge>
        ),
    },
    {
      id: 'parent_name',
      accessorKey: 'parent_name',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:menus.columns.parent')}
        />
      ),
      cell: ({ row }) =>
        row.original.parent_name ? (
          <Badge variant='outline' className='text-xs font-normal'>
            {row.original.parent_name}
          </Badge>
        ) : (
          <span className='text-sm text-muted-foreground'>-</span>
        ),
    },
    {
      id: 'permission',
      accessorFn: (row) => row.permission_code ?? '-',
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:menus.columns.permission')}
        />
      ),
      cell: ({ row }) =>
        row.original.permission_code ? (
          <Badge variant='outline' className='font-mono text-[11px]'>
            {row.original.permission_code}
          </Badge>
        ) : (
          <span className='text-sm text-muted-foreground'>-</span>
        ),
    },
    {
      id: 'is_active',
      accessorKey: 'is_active',
      meta: { filterType: 'boolean' },
      enableGlobalFilter: true,
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t('settings:menus.columns.status')}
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
            ? t('settings:menus.columns.active')
            : t('settings:menus.columns.inactive')}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: () => (
        <div className='text-right'>{t('settings:menus.columns.actions')}</div>
      ),
      enableSorting: false,
      enableHiding: false,
      enableColumnFilter: false,
      enableGlobalFilter: false,
      enablePinning: false,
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

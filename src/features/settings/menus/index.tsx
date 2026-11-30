import {
  type DragEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  GripVertical,
  Loader2,
  Menu as MenuIcon,
  Plus,
  Save,
  Trash2,
  Undo2,
} from 'lucide-react'
import { toast } from 'sonner'
import type { MenuNode, Permission } from '@/types/api'
import type { FormDialogMode } from '@/types/ui'
import { getErrorMessage } from '@/api/errors'
import { queryKeys } from '@/api/query-keys'
import {
  bulkDeleteMenus,
  deleteMenu,
  getMenuTree,
  reorderMenus,
} from '@/api/services/menus'
import { listAllPermissions } from '@/api/services/permissions'
import { useAuthStore } from '@/stores/auth-store'
import { createDragGhost } from '@/lib/drag-ghost'
import { getNavigationIcon } from '@/lib/navigation-icons'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { ConfirmDialog } from '@/components/confirm-dialog'
import {
  DataTable,
  DataTableBulkActions,
  type DataTableColumnDef,
  DataTableColumnHeader,
  type DataTableInstance,
  type DataTableRow,
  DataTableRowActions,
  DataTableToolbar,
  createSelectColumn,
} from '@/components/data-table'
import { BasicPage } from '@/components/global-layout/basic-page'
import { Main } from '@/components/layout/main'
import {
  SettingsLoadErrorCard,
  SettingsNoPermissionCard,
} from '../components/settings-states'
import { MenuFormDialog } from './components/menu-form-dialog'

interface FlatMenuItem extends MenuNode {
  parent_name?: string
  level: number
}

function buildFlatMenus(
  nodes: readonly MenuNode[],
  parentName?: string,
  level = 0
): FlatMenuItem[] {
  return nodes.flatMap((node) => [
    {
      ...node,
      parent_name: parentName,
      level,
    },
    ...buildFlatMenus(node.children ?? [], node.name, level + 1),
  ])
}

function isOrderingDisabled(table: DataTableInstance<FlatMenuItem>): boolean {
  const { sorting, columnFilters, globalFilter } = table.store.state
  return sorting.length > 0 || columnFilters.length > 0 || Boolean(globalFilter)
}

export function MenusPage() {
  const { t } = useTranslation(['settings', 'common'])
  const queryClient = useQueryClient()
  const refreshMe = useAuthStore((state) => state.refreshMe)
  const canView = useAuthStore((state) =>
    state.hasPermission('settings.menus.view')
  )
  const canCreate = useAuthStore((state) =>
    state.hasPermission('settings.menus.create')
  )
  const canUpdate = useAuthStore((state) =>
    state.hasPermission('settings.menus.update')
  )
  const canDelete = useAuthStore((state) =>
    state.hasPermission('settings.menus.delete')
  )

  const { data, error, isError, isFetching, isPending, refetch } = useQuery({
    queryKey: queryKeys.menus.tree,
    queryFn: () => getMenuTree(true),
    enabled: canView,
  })

  const { data: permissionsData } = useQuery({
    queryKey: queryKeys.permissions.options,
    queryFn: () => listAllPermissions(),
    enabled: canView,
  })

  const menus = useMemo(() => data ?? [], [data])
  const permissions = useMemo<Permission[]>(
    () => permissionsData ?? [],
    [permissionsData]
  )

  const initialRows = useMemo(() => buildFlatMenus(menus), [menus])
  const [reorderedRows, setReorderedRows] = useState<{
    base: FlatMenuItem[]
    rows: FlatMenuItem[]
  } | null>(null)
  const [isSavingOrder, setIsSavingOrder] = useState(false)
  const [draggedItem, setDraggedItem] = useState<FlatMenuItem | null>(null)
  const [dragOverItem, setDragOverItem] = useState<FlatMenuItem | null>(null)

  const localRows =
    reorderedRows && reorderedRows.base === initialRows
      ? reorderedRows.rows
      : initialRows
  const hasOrderChanged =
    reorderedRows !== null &&
    reorderedRows.base === initialRows &&
    localRows.some(
      (item, index) => item.m_menus_id !== initialRows[index]?.m_menus_id
    )

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<FormDialogMode>('create')
  const [selectedMenu, setSelectedMenu] = useState<MenuNode | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<MenuNode | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [bulkDeleteIds, setBulkDeleteIds] = useState<number[]>([])
  const [bulkDeleteTable, setBulkDeleteTable] =
    useState<DataTableInstance<FlatMenuItem> | null>(null)
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')

  useEffect(() => {
    return () => {
      document.body.classList.remove('cursor-grabbing')
    }
  }, [])

  const invalidateMenus = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.menus.all }),
      refreshMe().catch(() => {}),
    ])
  }, [queryClient, refreshMe])

  const handleDragEnd = useCallback(() => {
    setDraggedItem(null)
    setDragOverItem(null)
    document.body.classList.remove('cursor-grabbing')
  }, [])

  const handleDragStart = useCallback(
    (item: FlatMenuItem, event: DragEvent<HTMLButtonElement>) => {
      if (!canUpdate) return
      setDraggedItem(item)
      setDragOverItem(null)
      document.body.classList.add('cursor-grabbing')
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', String(item.m_menus_id))
        const ghost = createDragGhost(item.name, 'row')
        document.body.appendChild(ghost)
        event.dataTransfer.setDragImage(ghost, 20, 18)
        requestAnimationFrame(() => {
          ghost.remove()
        })
      }
    },
    [canUpdate]
  )

  const handleDrop = useCallback(
    (targetItem: FlatMenuItem) => {
      if (!draggedItem) return

      const sourceParent = draggedItem.parent_id ?? null
      const targetParent = targetItem.parent_id ?? null

      if (
        sourceParent !== targetParent ||
        draggedItem.m_menus_id === targetItem.m_menus_id
      ) {
        handleDragEnd()
        return
      }

      const list = [...localRows]
      if (draggedItem.level === 0) {
        const fromIndex = list.findIndex(
          (item) => item.m_menus_id === draggedItem.m_menus_id
        )
        if (fromIndex === -1) {
          handleDragEnd()
          return
        }

        let childCount = 0
        for (let index = fromIndex + 1; index < list.length; index += 1) {
          if (list[index]?.parent_id === draggedItem.m_menus_id) {
            childCount += 1
          } else {
            break
          }
        }

        const movedBlock = list.splice(fromIndex, 1 + childCount)
        let toIndex = list.findIndex(
          (item) => item.m_menus_id === targetItem.m_menus_id
        )
        if (toIndex === -1) {
          toIndex = list.length
        } else if (fromIndex < toIndex) {
          let targetChildCount = 0
          for (let index = toIndex + 1; index < list.length; index += 1) {
            if (list[index]?.parent_id === targetItem.m_menus_id) {
              targetChildCount += 1
            } else {
              break
            }
          }
          toIndex += 1 + targetChildCount
        }

        list.splice(toIndex, 0, ...movedBlock)
      } else {
        const fromIndex = list.findIndex(
          (item) => item.m_menus_id === draggedItem.m_menus_id
        )
        const toIndex = list.findIndex(
          (item) => item.m_menus_id === targetItem.m_menus_id
        )
        if (fromIndex === -1 || toIndex === -1) {
          handleDragEnd()
          return
        }
        const [moved] = list.splice(fromIndex, 1)
        if (moved) list.splice(toIndex, 0, moved)
      }

      const hasChanges =
        initialRows.length === list.length &&
        list.some(
          (item, index) => item.m_menus_id !== initialRows[index]?.m_menus_id
        )
      setReorderedRows(hasChanges ? { base: initialRows, rows: list } : null)
      handleDragEnd()
    },
    [draggedItem, handleDragEnd, initialRows, localRows]
  )

  const handleResetOrder = () => {
    setReorderedRows(null)
    handleDragEnd()
  }

  const handleSubmitOrder = async () => {
    if (isSavingOrder || !hasOrderChanged) return

    const groups: Array<Array<{ id: number; sort_order: number }>> = []
    const roots = localRows.filter((item) => item.level === 0)
    if (roots.length > 0) {
      groups.push(
        roots.map((item, index) => ({
          id: item.m_menus_id,
          sort_order: index + 1,
        }))
      )
    }

    const childrenByParent = new Map<number, FlatMenuItem[]>()
    for (const child of localRows.filter((item) => item.level > 0)) {
      if (child.parent_id === null || child.parent_id === undefined) continue
      const group = childrenByParent.get(child.parent_id) ?? []
      group.push(child)
      childrenByParent.set(child.parent_id, group)
    }

    for (const group of childrenByParent.values()) {
      groups.push(
        group.map((child, index) => ({
          id: child.m_menus_id,
          sort_order: index + 1,
        }))
      )
    }

    setIsSavingOrder(true)
    try {
      for (const items of groups) {
        if (items.length > 0) {
          await reorderMenus(items)
        }
      }
      toast.success(t('settings:menus.toast.reordered'))
      setReorderedRows(null)
      await invalidateMenus()
    } catch (err) {
      toast.error(getErrorMessage(err, t('settings:menus.toast.reorderError')))
    } finally {
      setIsSavingOrder(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteLoading) return
    setDeleteLoading(true)
    try {
      await deleteMenu(deleteTarget.m_menus_id)
      toast.success(t('settings:menus.toast.deleted'))
      setDeleteTarget(null)
      await invalidateMenus()
    } catch (err) {
      toast.error(getErrorMessage(err, t('settings:menus.toast.deleteError')))
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleConfirmBulkDelete = async () => {
    if (
      bulkDeleteIds.length === 0 ||
      bulkDeleteLoading ||
      deleteConfirmText.trim() !== 'DELETE'
    ) {
      return
    }
    setBulkDeleteLoading(true)
    try {
      const result = await bulkDeleteMenus(bulkDeleteIds)
      toast.success(
        t('settings:menus.toast.bulkDeleted', { count: result.deleted })
      )
      setBulkDeleteIds([])
      setDeleteConfirmText('')
      bulkDeleteTable?.resetRowSelection()
      setBulkDeleteTable(null)
      await invalidateMenus()
    } catch (err) {
      toast.error(getErrorMessage(err, t('settings:menus.toast.deleteError')))
    } finally {
      setBulkDeleteLoading(false)
    }
  }

  const getRowProps = useCallback(
    (
      row: DataTableRow<FlatMenuItem>,
      table: DataTableInstance<FlatMenuItem>
    ) => {
      if (isOrderingDisabled(table)) {
        return { className: 'transition-colors duration-150' }
      }

      const isTarget =
        dragOverItem?.m_menus_id === row.original.m_menus_id &&
        draggedItem?.m_menus_id !== row.original.m_menus_id
      const isSource = draggedItem?.m_menus_id === row.original.m_menus_id

      return {
        className: cn(
          'transition-colors duration-150',
          draggedItem && 'cursor-grabbing',
          isSource && 'bg-muted/40 opacity-40',
          isTarget && 'bg-primary/10'
        ),
        onDragOver: (event: DragEvent<HTMLTableRowElement>) => {
          if (!draggedItem) return
          event.preventDefault()
          event.dataTransfer.dropEffect = 'move'

          const sourceParent = draggedItem.parent_id ?? null
          const targetParent = row.original.parent_id ?? null
          setDragOverItem(
            sourceParent === targetParent &&
              draggedItem.m_menus_id !== row.original.m_menus_id
              ? row.original
              : null
          )
        },
        onDragLeave: () => {
          if (dragOverItem?.m_menus_id === row.original.m_menus_id) {
            setDragOverItem(null)
          }
        },
        onDrop: (event: DragEvent<HTMLTableRowElement>) => {
          event.preventDefault()
          handleDrop(row.original)
        },
      }
    },
    [dragOverItem?.m_menus_id, draggedItem, handleDrop]
  )

  const columns = useMemo<DataTableColumnDef<FlatMenuItem, unknown>[]>(
    () => [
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
              onDragStart={(event) => handleDragStart(row.original, event)}
              onDragEnd={handleDragEnd}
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
          const isChild = row.original.level > 0
          return (
            <div
              className={cn(
                'flex items-center gap-2 text-sm',
                isChild
                  ? 'ml-6 border-l-2 border-muted pl-3 text-muted-foreground'
                  : 'font-medium text-foreground'
              )}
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
        meta: { filterType: 'boolean' },
        accessorFn: (row) => (row.is_active ? 'true' : 'false'),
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
          <div className='text-right'>
            {t('settings:menus.columns.actions')}
          </div>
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
            onView={() => {
              setFormMode('view')
              setSelectedMenu(row.original)
              setFormOpen(true)
            }}
            onEdit={() => {
              setFormMode('edit')
              setSelectedMenu(row.original)
              setFormOpen(true)
            }}
            onDelete={() => setDeleteTarget(row.original)}
          />
        ),
      },
    ],
    [canDelete, canUpdate, handleDragEnd, handleDragStart, t]
  )

  return (
    <Main>
      <BasicPage
        title={t('settings:menus.title')}
        description={t('settings:menus.description')}
        actions={
          canCreate ? (
            <Button
              type='button'
              size='sm'
              onClick={() => {
                setFormMode('create')
                setSelectedMenu(null)
                setFormOpen(true)
              }}
            >
              <Plus className='mr-2 size-4' />
              {t('settings:menus.createButton')}
            </Button>
          ) : null
        }
      >
        {!canView ? (
          <SettingsNoPermissionCard
            message={t('settings:menus.noPermission')}
          />
        ) : isError ? (
          <SettingsLoadErrorCard
            title={t('settings:menus.loadErrorTitle')}
            description={getErrorMessage(error, t('settings:menus.loadError'))}
            isFetching={isFetching}
            onRetry={() => void refetch()}
          />
        ) : (
          <DataTable
            columns={columns}
            data={localRows}
            loading={isPending}
            fetching={isFetching && !isPending}
            paginated={false}
            rowProps={getRowProps}
            toolbar={(table) => (
              <DataTableToolbar
                table={table}
                searchPlaceholder={t('settings:menus.searchPlaceholder')}
              />
            )}
            bulkActions={(table) => {
              if (!canDelete) return null
              return (
                <DataTableBulkActions table={table} entityName='menus'>
                  <Button
                    type='button'
                    variant='destructive'
                    size='icon'
                    aria-label={t('common:actions.bulkDelete')}
                    title={t('common:actions.bulkDelete')}
                    onClick={() => {
                      const ids = table
                        .getSelectedRowModel()
                        .rows.map((row) => row.original.m_menus_id)
                      if (ids.length === 0) return
                      setBulkDeleteTable(table)
                      setDeleteConfirmText('')
                      setBulkDeleteIds(ids)
                    }}
                  >
                    <Trash2 className='size-4' />
                  </Button>
                </DataTableBulkActions>
              )
            }}
            empty={() => (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant='icon'>
                    <MenuIcon />
                  </EmptyMedia>
                  <EmptyTitle>{t('settings:menus.emptyTitle')}</EmptyTitle>
                  <EmptyDescription>
                    {t('settings:menus.emptyDesc')}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          />
        )}

        {hasOrderChanged && (
          <div className='fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl transition-all duration-300 ease-out'>
            <section className='flex items-center gap-3 rounded-xl border bg-background/95 p-2 shadow-2xl backdrop-blur-lg supports-[backdrop-filter]:bg-background/80'>
              <div className='flex items-center gap-2 pl-2 text-sm font-medium text-foreground'>
                <span className='relative flex size-2'>
                  <span className='absolute inline-flex size-full animate-ping rounded-full bg-amber-400 opacity-75' />
                  <span className='relative inline-flex size-2 rounded-full bg-amber-500' />
                </span>
                <span>{t('settings:menus.orderChangedNotice')}</span>
              </div>

              <Separator orientation='vertical' className='h-5' />

              <div className='flex items-center gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  className='h-8 gap-1.5 text-xs'
                  disabled={isSavingOrder}
                  onClick={handleResetOrder}
                >
                  <Undo2 className='size-3.5' />
                  {t('settings:menus.resetOrder')}
                </Button>
                <Button
                  type='button'
                  size='sm'
                  className='h-8 gap-1.5 text-xs'
                  disabled={isSavingOrder}
                  onClick={() => void handleSubmitOrder()}
                >
                  {isSavingOrder ? (
                    <Loader2 className='size-3.5 animate-spin' />
                  ) : (
                    <Save className='size-3.5' />
                  )}
                  {t('settings:menus.saveOrder')}
                </Button>
              </div>
            </section>
          </div>
        )}

        <MenuFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          mode={formMode}
          menu={selectedMenu}
          menus={menus}
          permissions={permissions}
          onSaved={invalidateMenus}
        />

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          title={t('settings:menus.confirm.deleteTitle')}
          desc={t('settings:menus.confirm.deleteDesc', {
            name: deleteTarget?.name ?? '',
          })}
          confirmText={t('common:actions.delete')}
          cancelBtnText={t('common:actions.cancel')}
          destructive
          isLoading={deleteLoading}
          handleConfirm={handleConfirmDelete}
        />

        <ConfirmDialog
          open={bulkDeleteIds.length > 0}
          onOpenChange={(open) => {
            if (!open) {
              setBulkDeleteIds([])
              setBulkDeleteTable(null)
              setDeleteConfirmText('')
            }
          }}
          title={t('settings:menus.confirm.bulkDeleteTitle', {
            count: bulkDeleteIds.length,
          })}
          desc={t('settings:menus.confirm.bulkDeleteDesc')}
          confirmText={t('common:actions.delete')}
          cancelBtnText={t('common:actions.cancel')}
          destructive
          disabled={deleteConfirmText.trim() !== 'DELETE'}
          isLoading={bulkDeleteLoading}
          handleConfirm={handleConfirmBulkDelete}
        >
          <div className='space-y-2'>
            <p className='text-sm text-muted-foreground'>
              {t('settings:menus.confirm.bulkTypeDeleteHint')}
            </p>
            <Input
              value={deleteConfirmText}
              onChange={(event) => setDeleteConfirmText(event.target.value)}
              placeholder={t('settings:menus.confirm.bulkInputPlaceholder')}
              autoComplete='off'
            />
          </div>
        </ConfirmDialog>
      </BasicPage>
    </Main>
  )
}

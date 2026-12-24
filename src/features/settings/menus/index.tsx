import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  Loader2,
  Menu as MenuIcon,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Undo2,
} from 'lucide-react'
import type { MenuNode } from '@/types/api'
import type { FormDialogMode } from '@/types/ui'
import { queryKeys } from '@/api/query-keys'
import { getMenuTree } from '@/api/services/menus'
import { listAllPermissions } from '@/api/services/permissions'
import { useAuthStore } from '@/stores/auth-store'
import { getErrorMessage } from '@/lib/error-message'
import {
  useBulkDeleteResource,
  useDeleteResource,
} from '@/hooks/use-delete-resource'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
  type DataTableInstance,
  DataTableToolbar,
} from '@/components/data-table'
import { ResourceListPage } from '@/components/resource-list/resource-list-page'
import { MenuFormDialog } from './components/menu-form-dialog'
import { createMenuColumns } from './data/columns'
import { useMenuMutations } from './hooks/use-menu-mutations'
import { type FlatMenuItem, useMenuOrdering } from './hooks/use-menu-ordering'

export function MenusPage() {
  const { t } = useTranslation(['settings', 'common'])
  const mutations = useMenuMutations()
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
  const canViewPermissions = useAuthStore((state) =>
    state.hasPermission('settings.permissions.view')
  )

  const { data, error, isError, isFetching, isPending, refetch } = useQuery({
    queryKey: queryKeys.menus.tree,
    queryFn: ({ signal }) => getMenuTree(true, signal),
    enabled: canView,
  })

  const {
    data: permissionsData,
    isError: isPermissionsError,
    isFetching: isPermissionsFetching,
    refetch: refetchPermissions,
  } = useQuery({
    queryKey: queryKeys.permissions.options,
    queryFn: ({ signal }) => listAllPermissions(5, signal),
    enabled: canView && canViewPermissions,
  })

  const menus = data ?? []
  const permissions = permissionsData ?? []
  const hasData = Boolean(data)

  const ordering = useMenuOrdering(menus, canUpdate)

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<FormDialogMode>('create')
  const [selectedMenu, setSelectedMenu] = useState<MenuNode | null>(null)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')

  const deleteState = useDeleteResource<FlatMenuItem, number>({
    mutation: mutations.remove,
    getTargetId: (menu) => menu.m_menus_id,
  })

  const bulkDelete = useBulkDeleteResource<number>({
    mutation: mutations.bulkRemove,
    validate: (ids) =>
      ids.length > 100 ? t('settings:menus.confirm.maxBulkLimit') : null,
  })

  const columns = useMemo(
    () =>
      createMenuColumns({
        t,
        canUpdate,
        canDelete,
        onView: (menu) => {
          setFormMode('view')
          setSelectedMenu(menu)
          setFormOpen(true)
        },
        onEdit: (menu) => {
          setFormMode('edit')
          setSelectedMenu(menu)
          setFormOpen(true)
        },
        onDelete: deleteState.open,
        onDragStart: ordering.handleDragStart,
        onDragEnd: ordering.handleDragEnd,
      }),
    [
      canDelete,
      canUpdate,
      deleteState.open,
      ordering.handleDragEnd,
      ordering.handleDragStart,
      t,
    ]
  )

  const openBulkDelete = (table: DataTableInstance<FlatMenuItem>) => {
    const ids = table
      .getSelectedRowModel()
      .rows.map((row) => row.original.m_menus_id)
    setDeleteConfirmText('')
    bulkDelete.open(table, ids)
  }

  return (
    <ResourceListPage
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
      canView={canView}
      noPermissionMessage={t('settings:menus.noPermission')}
      isError={isError}
      hasData={hasData}
      errorTitle={t('settings:menus.loadErrorTitle')}
      errorDescription={getErrorMessage(error, t('settings:menus.loadError'))}
      retryLabel={t('common:actions.retry')}
      isFetching={isFetching}
      onRetry={() => void refetch()}
      dialogs={
        <>
          <MenuFormDialog
            open={formOpen}
            onOpenChange={setFormOpen}
            mode={formMode}
            menu={selectedMenu}
            menus={menus}
            permissions={permissions}
            mutations={mutations}
          />

          <ConfirmDialog
            open={deleteState.target !== null}
            onOpenChange={(open) => {
              if (!open) deleteState.close()
            }}
            title={t('settings:menus.confirm.deleteTitle')}
            desc={t('settings:menus.confirm.deleteDesc', {
              name: deleteState.target?.name ?? '',
            })}
            confirmText={t('common:actions.delete')}
            cancelBtnText={t('common:actions.cancel')}
            destructive
            isLoading={deleteState.isPending}
            handleConfirm={() => void deleteState.confirm()}
          />

          <ConfirmDialog
            open={bulkDelete.count > 0}
            onOpenChange={(open) => {
              if (!open) {
                bulkDelete.close()
                setDeleteConfirmText('')
              }
            }}
            title={t('settings:menus.confirm.bulkDeleteTitle', {
              count: bulkDelete.count,
            })}
            desc={t('settings:menus.confirm.bulkDeleteDesc')}
            confirmText={t('common:actions.delete')}
            cancelBtnText={t('common:actions.cancel')}
            destructive
            disabled={
              deleteConfirmText.trim() !==
              t('settings:menus.confirm.bulkConfirmWord')
            }
            isLoading={bulkDelete.isPending}
            handleConfirm={() => {
              if (
                deleteConfirmText.trim() !==
                t('settings:menus.confirm.bulkConfirmWord')
              ) {
                return
              }
              void bulkDelete.confirm()
            }}
          >
            <div className='space-y-2'>
              <p className='text-sm text-muted-foreground'>
                {t('settings:menus.confirm.bulkTypeDeleteHint', {
                  word: t('settings:menus.confirm.bulkConfirmWord'),
                })}
              </p>
              <Input
                value={deleteConfirmText}
                onChange={(event) => setDeleteConfirmText(event.target.value)}
                placeholder={t('settings:menus.confirm.bulkInputPlaceholder')}
                autoComplete='off'
              />
            </div>
          </ConfirmDialog>
        </>
      }
    >
      {!canViewPermissions ? (
        <Alert className='mb-4'>
          <AlertTriangle className='size-4' />
          <AlertDescription>
            {t('settings:menus.permissionsNoPermission')}
          </AlertDescription>
        </Alert>
      ) : isPermissionsError ? (
        <Alert variant='destructive' className='mb-4'>
          <AlertTriangle className='size-4' />
          <AlertDescription className='flex flex-wrap items-center justify-between gap-3'>
            <span>{t('settings:menus.permissionsLoadError')}</span>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={isPermissionsFetching}
              onClick={() => void refetchPermissions()}
            >
              <RefreshCw
                className={`mr-2 size-3.5 ${isPermissionsFetching ? 'animate-spin' : ''}`}
              />
              {t('common:actions.retry')}
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <DataTable
        columns={columns}
        data={ordering.rows}
        loading={isPending}
        fetching={isFetching && !isPending}
        paginated={false}
        rowProps={ordering.getRowProps}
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
                onClick={() => openBulkDelete(table)}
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

      {ordering.hasOrderChanged && (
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
                disabled={ordering.isSavingOrder}
                onClick={ordering.handleResetOrder}
              >
                <Undo2 className='size-3.5' />
                {t('settings:menus.resetOrder')}
              </Button>
              <Button
                type='button'
                size='sm'
                className='h-8 gap-1.5 text-xs'
                disabled={ordering.isSavingOrder}
                onClick={() => void ordering.handleSubmitOrder()}
              >
                {ordering.isSavingOrder ? (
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
    </ResourceListPage>
  )
}

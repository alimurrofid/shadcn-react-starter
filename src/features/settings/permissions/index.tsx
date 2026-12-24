import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { KeyRound, Plus, Trash2 } from 'lucide-react'
import type { Permission } from '@/types/api'
import type { FormDialogMode } from '@/types/ui'
import { queryKeys } from '@/api/query-keys'
import { listPermissions } from '@/api/services/permissions'
import { useAuthStore } from '@/stores/auth-store'
import { getErrorMessage } from '@/lib/error-message'
import {
  useBulkDeleteResource,
  useDeleteResource,
} from '@/hooks/use-delete-resource'
import {
  createServerPagination,
  useServerDataTable,
} from '@/hooks/use-server-data-table'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { ConfirmDialog } from '@/components/confirm-dialog'
import {
  DataTable,
  DataTableBulkActions,
  DataTableToolbar,
} from '@/components/data-table'
import { ResourceListPage } from '@/components/resource-list/resource-list-page'
import { PermissionFormDialog } from './components/permission-form-dialog'
import { createPermissionColumns } from './data/columns'
import { usePermissionMutations } from './hooks/use-permission-mutations'

const PERMISSION_SORT_FIELDS = [
  'code',
  'name',
  'group_name',
  'description',
  'is_active',
  'created_at',
] as const

export function PermissionsPage() {
  const { t } = useTranslation(['settings', 'common'])
  const mutations = usePermissionMutations()
  const canView = useAuthStore((state) =>
    state.hasPermission('settings.permissions.view')
  )
  const canCreate = useAuthStore((state) =>
    state.hasPermission('settings.permissions.create')
  )
  const canUpdate = useAuthStore((state) =>
    state.hasPermission('settings.permissions.update')
  )
  const canDelete = useAuthStore((state) =>
    state.hasPermission('settings.permissions.delete')
  )

  const {
    state,
    query,
    setPage,
    setPageSize,
    serverSorting,
    serverFiltering,
    serverGlobalFilter,
  } = useServerDataTable({
    defaultSort: 'created_at',
    defaultDir: 'desc',
    allowedSorts: PERMISSION_SORT_FIELDS,
    columnTypes: {
      is_active: 'boolean',
    },
  })

  const { data, error, isError, isFetching, isPending, refetch } = useQuery({
    queryKey: queryKeys.permissions.list(query),
    queryFn: ({ signal }) => listPermissions(query, signal),
    enabled: canView,
    placeholderData: keepPreviousData,
  })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<FormDialogMode>('create')
  const [selectedPermission, setSelectedPermission] =
    useState<Permission | null>(null)

  const permissions = data?.data ?? []
  const total = data?.meta.total ?? 0
  const hasData = Boolean(data)

  const clampPageAfterDelete = (deletedCount: number) => {
    if (
      permissions.length > 0 &&
      deletedCount >= permissions.length &&
      state.page > 1
    ) {
      setPage(state.page - 1)
    }
  }

  const deleteState = useDeleteResource<Permission, number>({
    mutation: mutations.remove,
    getTargetId: (permission) => permission.m_permissions_id,
    onDeleted: clampPageAfterDelete,
  })

  const bulkDelete = useBulkDeleteResource<number>({
    mutation: mutations.bulkRemove,
    validate: (ids) =>
      ids.length > 100 ? t('settings:permissions.confirm.maxBulkLimit') : null,
    onDeleted: clampPageAfterDelete,
  })

  const serverPagination = useMemo(
    () => createServerPagination(state, total, setPage, setPageSize),
    [setPage, setPageSize, state, total]
  )

  const columns = useMemo(
    () =>
      createPermissionColumns({
        t,
        canUpdate,
        canDelete,
        onView: (permission) => {
          setFormMode('view')
          setSelectedPermission(permission)
          setFormOpen(true)
        },
        onEdit: (permission) => {
          setFormMode('edit')
          setSelectedPermission(permission)
          setFormOpen(true)
        },
        onDelete: deleteState.open,
      }),
    [canDelete, canUpdate, deleteState.open, t]
  )

  return (
    <ResourceListPage
      title={t('settings:permissions.title')}
      description={t('settings:permissions.description')}
      actions={
        canCreate ? (
          <Button
            type='button'
            size='sm'
            onClick={() => {
              setFormMode('create')
              setSelectedPermission(null)
              setFormOpen(true)
            }}
          >
            <Plus className='mr-2 size-4' />
            {t('settings:permissions.createButton')}
          </Button>
        ) : null
      }
      canView={canView}
      noPermissionMessage={t('settings:permissions.noPermission')}
      isError={isError}
      hasData={hasData}
      errorTitle={t('settings:permissions.loadErrorTitle')}
      errorDescription={getErrorMessage(
        error,
        t('settings:permissions.loadError')
      )}
      retryLabel={t('common:actions.retry')}
      isFetching={isFetching}
      onRetry={() => void refetch()}
      dialogs={
        <>
          <PermissionFormDialog
            open={formOpen}
            onOpenChange={setFormOpen}
            mode={formMode}
            permission={selectedPermission}
            mutations={mutations}
          />

          <ConfirmDialog
            open={deleteState.target !== null}
            onOpenChange={(open) => {
              if (!open) deleteState.close()
            }}
            title={t('settings:permissions.confirm.deleteTitle')}
            desc={t('settings:permissions.confirm.deleteDesc', {
              name: deleteState.target?.name || deleteState.target?.code || '',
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
              if (!open) bulkDelete.close()
            }}
            title={t('settings:permissions.confirm.bulkDeleteTitle')}
            desc={t('settings:permissions.confirm.bulkDeleteDesc', {
              count: bulkDelete.count,
            })}
            confirmText={t('common:actions.delete')}
            cancelBtnText={t('common:actions.cancel')}
            destructive
            isLoading={bulkDelete.isPending}
            handleConfirm={() => void bulkDelete.confirm()}
          />
        </>
      }
    >
      <DataTable
        columns={columns}
        data={permissions}
        loading={isPending}
        fetching={isFetching && !isPending}
        serverPagination={serverPagination}
        serverSorting={serverSorting}
        serverFiltering={serverFiltering}
        serverGlobalFilter={serverGlobalFilter}
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            searchPlaceholder={t('settings:permissions.searchPlaceholder')}
          />
        )}
        bulkActions={(table) => {
          if (!canDelete) return null
          return (
            <DataTableBulkActions table={table} entityName='permissions'>
              <Button
                type='button'
                variant='destructive'
                size='icon'
                aria-label={t('common:actions.bulkDelete')}
                title={t('common:actions.bulkDelete')}
                onClick={() =>
                  bulkDelete.open(
                    table,
                    table
                      .getSelectedRowModel()
                      .rows.map((row) => row.original.m_permissions_id)
                  )
                }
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
                <KeyRound />
              </EmptyMedia>
              <EmptyTitle>{t('settings:permissions.emptyTitle')}</EmptyTitle>
              <EmptyDescription>
                {t('settings:permissions.emptyDesc')}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      />
    </ResourceListPage>
  )
}

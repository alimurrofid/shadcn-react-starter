import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Plus, Shield, Trash2 } from 'lucide-react'
import type { Role } from '@/types/api'
import type { FormDialogMode } from '@/types/ui'
import { queryKeys } from '@/api/query-keys'
import { listRoles } from '@/api/services/roles'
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
import { RoleFormDialog } from './components/role-form-dialog'
import { createRoleColumns } from './data/columns'
import { useRoleMutations } from './hooks/use-role-mutations'

const ROLE_SORT_FIELDS = [
  'code',
  'name',
  'description',
  'is_active',
  'created_at',
] as const

export function RolesPage() {
  const { t } = useTranslation(['settings', 'common'])
  const mutations = useRoleMutations()
  const canView = useAuthStore((state) =>
    state.hasPermission('settings.roles.view')
  )
  const canCreate = useAuthStore((state) =>
    state.hasPermission('settings.roles.create')
  )
  const canUpdate = useAuthStore((state) =>
    state.hasPermission('settings.roles.update')
  )
  const canDelete = useAuthStore((state) =>
    state.hasPermission('settings.roles.delete')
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
    allowedSorts: ROLE_SORT_FIELDS,
    columnTypes: {
      is_active: 'boolean',
    },
  })

  const { data, error, isError, isFetching, isPending, refetch } = useQuery({
    queryKey: queryKeys.roles.list(query),
    queryFn: ({ signal }) => listRoles(query, signal),
    enabled: canView,
    placeholderData: keepPreviousData,
  })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<FormDialogMode>('create')
  const [selectedRole, setSelectedRole] = useState<Role | null>(null)

  const roles = data?.data ?? []
  const total = data?.meta.total ?? 0
  const hasData = Boolean(data)

  const clampPageAfterDelete = (deletedCount: number) => {
    if (roles.length > 0 && deletedCount >= roles.length && state.page > 1) {
      setPage(state.page - 1)
    }
  }

  const deleteState = useDeleteResource<Role, number>({
    mutation: mutations.remove,
    getTargetId: (role) => role.m_roles_id,
    onDeleted: clampPageAfterDelete,
  })

  const bulkDelete = useBulkDeleteResource<number>({
    mutation: mutations.bulkRemove,
    validate: (ids) => {
      const selected = roles.filter((role) => ids.includes(role.m_roles_id))
      if (selected.some((role) => role.is_super_admin)) {
        return t('settings:roles.confirm.bulkSuperAdminProtected')
      }
      if (ids.length > 100) {
        return t('settings:roles.confirm.maxBulkLimit')
      }
      return null
    },
    onDeleted: clampPageAfterDelete,
  })

  const serverPagination = useMemo(
    () => createServerPagination(state, total, setPage, setPageSize),
    [setPage, setPageSize, state, total]
  )

  const columns = useMemo(
    () =>
      createRoleColumns({
        t,
        canUpdate,
        canDelete,
        onView: (role) => {
          setFormMode('view')
          setSelectedRole(role)
          setFormOpen(true)
        },
        onEdit: (role) => {
          setFormMode('edit')
          setSelectedRole(role)
          setFormOpen(true)
        },
        onDelete: deleteState.open,
      }),
    [canDelete, canUpdate, deleteState.open, t]
  )

  return (
    <ResourceListPage
      title={t('settings:roles.title')}
      description={t('settings:roles.description')}
      actions={
        canCreate ? (
          <Button
            type='button'
            size='sm'
            onClick={() => {
              setFormMode('create')
              setSelectedRole(null)
              setFormOpen(true)
            }}
          >
            <Plus className='mr-2 size-4' />
            {t('settings:roles.createButton')}
          </Button>
        ) : null
      }
      canView={canView}
      noPermissionMessage={t('settings:roles.noPermission')}
      isError={isError}
      hasData={hasData}
      errorTitle={t('settings:roles.loadErrorTitle')}
      errorDescription={getErrorMessage(error, t('settings:roles.loadError'))}
      retryLabel={t('common:actions.retry')}
      isFetching={isFetching}
      onRetry={() => void refetch()}
      dialogs={
        <>
          <RoleFormDialog
            open={formOpen}
            onOpenChange={setFormOpen}
            mode={formMode}
            role={selectedRole}
            mutations={mutations}
          />

          <ConfirmDialog
            open={deleteState.target !== null}
            onOpenChange={(open) => {
              if (!open) deleteState.close()
            }}
            title={t('settings:roles.confirm.deleteTitle')}
            desc={t('settings:roles.confirm.deleteDesc', {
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
              if (!open) bulkDelete.close()
            }}
            title={t('settings:roles.confirm.bulkDeleteTitle')}
            desc={t('settings:roles.confirm.bulkDeleteDesc', {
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
        data={roles}
        loading={isPending}
        fetching={isFetching && !isPending}
        serverPagination={serverPagination}
        serverSorting={serverSorting}
        serverFiltering={serverFiltering}
        serverGlobalFilter={serverGlobalFilter}
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            searchPlaceholder={t('settings:roles.searchPlaceholder')}
          />
        )}
        bulkActions={(table) => {
          if (!canDelete) return null
          return (
            <DataTableBulkActions table={table} entityName='roles'>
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
                      .rows.map((row) => row.original.m_roles_id)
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
                <Shield />
              </EmptyMedia>
              <EmptyTitle>{t('settings:roles.emptyTitle')}</EmptyTitle>
              <EmptyDescription>
                {t('settings:roles.emptyDesc')}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      />
    </ResourceListPage>
  )
}

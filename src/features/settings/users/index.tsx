import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Plus, Trash2, Users } from 'lucide-react'
import type { User } from '@/types/api'
import { queryKeys } from '@/api/query-keys'
import { listUsers } from '@/api/services/users'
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
import { createUserColumns } from './data/columns'
import { useUserMutations } from './hooks/use-user-mutations'

const USER_SORT_FIELDS = [
  'name',
  'username',
  'email',
  'phone',
  'is_active',
  'last_login_at',
  'created_at',
] as const

export function UsersPage() {
  const { t } = useTranslation(['settings', 'common'])
  const navigate = useNavigate()
  const mutations = useUserMutations()
  const currentUserId = useAuthStore((state) => state.user?.m_users_id)
  const canView = useAuthStore((state) =>
    state.hasPermission('settings.users.view')
  )
  const canCreate = useAuthStore((state) =>
    state.hasPermission('settings.users.create')
  )
  const canUpdate = useAuthStore((state) =>
    state.hasPermission('settings.users.update')
  )
  const canDelete = useAuthStore((state) =>
    state.hasPermission('settings.users.delete')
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
    allowedSorts: USER_SORT_FIELDS,
    columnTypes: {
      is_active: 'boolean',
    },
  })

  const { data, error, isError, isFetching, isPending, refetch } = useQuery({
    queryKey: queryKeys.users.list(query),
    queryFn: ({ signal }) => listUsers(query, signal),
    enabled: canView,
    placeholderData: keepPreviousData,
  })

  const users = data?.data ?? []
  const total = data?.meta.total ?? 0
  const hasData = Boolean(data)

  const clampPageAfterDelete = (deletedCount: number) => {
    if (users.length > 0 && deletedCount >= users.length && state.page > 1) {
      setPage(state.page - 1)
    }
  }

  const deleteState = useDeleteResource<User, number>({
    mutation: mutations.remove,
    getTargetId: (user) => user.m_users_id,
    onDeleted: clampPageAfterDelete,
  })

  const bulkDelete = useBulkDeleteResource<number>({
    mutation: mutations.bulkRemove,
    validate: (ids) => {
      if (currentUserId !== undefined && ids.includes(currentUserId)) {
        return t('settings:users.confirm.bulkSelfProtected')
      }
      if (ids.length > 100) {
        return t('settings:users.confirm.maxBulkLimit')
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
      createUserColumns({
        t,
        canUpdate,
        canDelete,
        currentUserId,
        onView: (user) =>
          void navigate({
            to: '/settings/users/$id',
            params: { id: String(user.m_users_id) },
          }),
        onEdit: (user) =>
          void navigate({
            to: '/settings/users/$id/edit',
            params: { id: String(user.m_users_id) },
          }),
        onDelete: deleteState.open,
      }),
    [canDelete, canUpdate, currentUserId, deleteState.open, navigate, t]
  )

  return (
    <ResourceListPage
      title={t('settings:users.title')}
      description={t('settings:users.description')}
      actions={
        canCreate ? (
          <Button
            type='button'
            size='sm'
            onClick={() => void navigate({ to: '/settings/users/create' })}
          >
            <Plus className='mr-2 size-4' />
            {t('settings:users.createButton')}
          </Button>
        ) : null
      }
      canView={canView}
      noPermissionMessage={t('settings:users.noPermission')}
      isError={isError}
      hasData={hasData}
      errorTitle={t('settings:users.loadErrorTitle')}
      errorDescription={getErrorMessage(error, t('settings:users.loadError'))}
      retryLabel={t('common:actions.retry')}
      isFetching={isFetching}
      onRetry={() => void refetch()}
      dialogs={
        <>
          <ConfirmDialog
            open={deleteState.target !== null}
            onOpenChange={(open) => {
              if (!open) deleteState.close()
            }}
            title={t('settings:users.confirm.deleteTitle')}
            desc={t('settings:users.confirm.deleteDesc', {
              name:
                deleteState.target?.name || deleteState.target?.username || '',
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
            title={t('settings:users.confirm.bulkDeleteTitle')}
            desc={t('settings:users.confirm.bulkDeleteDesc', {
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
        data={users}
        loading={isPending}
        fetching={isFetching && !isPending}
        serverPagination={serverPagination}
        serverSorting={serverSorting}
        serverFiltering={serverFiltering}
        serverGlobalFilter={serverGlobalFilter}
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            searchPlaceholder={t('settings:users.searchPlaceholder')}
          />
        )}
        bulkActions={(table) => {
          if (!canDelete) return null
          return (
            <DataTableBulkActions table={table} entityName='users'>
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
                      .rows.map((row) => row.original.m_users_id)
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
                <Users />
              </EmptyMedia>
              <EmptyTitle>{t('settings:users.emptyTitle')}</EmptyTitle>
              <EmptyDescription>
                {t('settings:users.emptyDesc')}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      />
    </ResourceListPage>
  )
}

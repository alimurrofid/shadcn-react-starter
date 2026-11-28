import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { Table } from '@tanstack/react-table'
import { Plus, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import type { User } from '@/types/api'
import { getErrorMessage } from '@/api/errors'
import { queryKeys } from '@/api/query-keys'
import { bulkDeleteUsers, deleteUser, listUsers } from '@/api/services/users'
import { useAuthStore } from '@/stores/auth-store'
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
import { BasicPage } from '@/components/global-layout/basic-page'
import { Main } from '@/components/layout/main'
import {
  SettingsLoadErrorCard,
  SettingsNoPermissionCard,
} from '../components/settings-states'
import { createUserColumns } from './data/columns'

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
  const queryClient = useQueryClient()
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
    queryFn: () => listUsers(query),
    enabled: canView,
    placeholderData: keepPreviousData,
  })

  const [deleteTarget, setDeleteTarget] = useState<User | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [bulkDeleteIds, setBulkDeleteIds] = useState<number[]>([])
  const [bulkDeleteTable, setBulkDeleteTable] = useState<Table<User> | null>(
    null
  )
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false)

  const users = data?.data ?? []
  const total = data?.meta.total ?? 0
  const hasData = Boolean(data)

  const serverPagination = useMemo(
    () => createServerPagination(state, total, setPage, setPageSize),
    [setPage, setPageSize, state, total]
  )

  const invalidateUserQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.userAccess.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary }),
    ])
  }

  const columns = useMemo(
    () =>
      createUserColumns({
        t,
        canUpdate,
        canDelete,
        currentUserId,
        onView: (user) =>
          void navigate({
            to: '/settings/users/$id' as never,
            params: { id: String(user.m_users_id) } as never,
          }),
        onEdit: (user) =>
          void navigate({
            to: '/settings/users/$id/edit' as never,
            params: { id: String(user.m_users_id) } as never,
          }),
        onDelete: (user) => setDeleteTarget(user),
      }),
    [canDelete, canUpdate, currentUserId, navigate, t]
  )

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteLoading) return
    setDeleteLoading(true)
    try {
      await deleteUser(deleteTarget.m_users_id)
      toast.success(t('settings:users.toast.deleted'))
      setDeleteTarget(null)
      await invalidateUserQueries()
    } catch (err) {
      toast.error(getErrorMessage(err, t('settings:users.toast.deleteError')))
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleConfirmBulkDelete = async () => {
    if (bulkDeleteIds.length === 0 || bulkDeleteLoading) return
    setBulkDeleteLoading(true)
    try {
      const result = await bulkDeleteUsers(bulkDeleteIds)
      toast.success(
        t('settings:users.toast.bulkDeleted', { count: result.deleted })
      )
      setBulkDeleteIds([])
      bulkDeleteTable?.resetRowSelection()
      setBulkDeleteTable(null)
      await invalidateUserQueries()
    } catch (err) {
      toast.error(getErrorMessage(err, t('settings:users.toast.deleteError')))
    } finally {
      setBulkDeleteLoading(false)
    }
  }

  const handleOpenBulkDelete = (table: Table<User>) => {
    const ids = table
      .getSelectedRowModel()
      .rows.map((row) => row.original.m_users_id)
    if (ids.length === 0) return

    if (currentUserId && ids.includes(currentUserId)) {
      toast.error(t('settings:users.confirm.bulkSelfProtected'))
      return
    }
    if (ids.length > 100) {
      toast.error(t('settings:users.confirm.maxBulkLimit'))
      return
    }

    setBulkDeleteTable(table)
    setBulkDeleteIds(ids)
  }

  return (
    <Main>
      <BasicPage
        title={t('settings:users.title')}
        description={t('settings:users.description')}
        actions={
          canCreate ? (
            <Button
              type='button'
              size='sm'
              onClick={() =>
                void navigate({ to: '/settings/users/create' as never })
              }
            >
              <Plus className='mr-2 size-4' />
              {t('settings:users.createButton')}
            </Button>
          ) : null
        }
      >
        {!canView ? (
          <SettingsNoPermissionCard
            message={t('settings:users.noPermission')}
          />
        ) : isError && !hasData ? (
          <SettingsLoadErrorCard
            title={t('settings:users.loadErrorTitle')}
            description={getErrorMessage(error, t('settings:users.loadError'))}
            isFetching={isFetching}
            onRetry={() => void refetch()}
          />
        ) : (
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
                    onClick={() => handleOpenBulkDelete(table)}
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
        )}

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          title={t('settings:users.confirm.deleteTitle')}
          desc={t('settings:users.confirm.deleteDesc', {
            name: deleteTarget?.name || deleteTarget?.username || '',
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
            }
          }}
          title={t('settings:users.confirm.bulkDeleteTitle')}
          desc={t('settings:users.confirm.bulkDeleteDesc', {
            count: bulkDeleteIds.length,
          })}
          confirmText={t('common:actions.delete')}
          cancelBtnText={t('common:actions.cancel')}
          destructive
          isLoading={bulkDeleteLoading}
          handleConfirm={handleConfirmBulkDelete}
        />
      </BasicPage>
    </Main>
  )
}

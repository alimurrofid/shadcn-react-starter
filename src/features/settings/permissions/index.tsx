import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { Table } from '@tanstack/react-table'
import { KeyRound, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Permission } from '@/types/api'
import type { FormDialogMode } from '@/types/ui'
import { getErrorMessage } from '@/api/errors'
import { queryKeys } from '@/api/query-keys'
import {
  bulkDeletePermissions,
  deletePermission,
  listPermissions,
} from '@/api/services/permissions'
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
import { PermissionFormDialog } from './components/permission-form-dialog'
import { createPermissionColumns } from './data/columns'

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
  const queryClient = useQueryClient()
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
    queryFn: () => listPermissions(query),
    enabled: canView,
    placeholderData: keepPreviousData,
  })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<FormDialogMode>('create')
  const [selectedPermission, setSelectedPermission] =
    useState<Permission | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Permission | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [bulkDeleteIds, setBulkDeleteIds] = useState<number[]>([])
  const [bulkDeleteTable, setBulkDeleteTable] =
    useState<Table<Permission> | null>(null)
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false)

  const permissions = data?.data ?? []
  const total = data?.meta.total ?? 0
  const hasData = Boolean(data)

  const serverPagination = useMemo(
    () => createServerPagination(state, total, setPage, setPageSize),
    [setPage, setPageSize, state, total]
  )

  const invalidatePermissionQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.permissions.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.rolePermissions.all,
      }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary }),
    ])
  }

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
        onDelete: (permission) => setDeleteTarget(permission),
      }),
    [canDelete, canUpdate, t]
  )

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteLoading) return
    setDeleteLoading(true)
    try {
      await deletePermission(deleteTarget.m_permissions_id)
      toast.success(t('settings:permissions.toast.deleted'))
      setDeleteTarget(null)
      await invalidatePermissionQueries()
    } catch (err) {
      toast.error(
        getErrorMessage(err, t('settings:permissions.toast.deleteError'))
      )
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleConfirmBulkDelete = async () => {
    if (bulkDeleteIds.length === 0 || bulkDeleteLoading) return
    setBulkDeleteLoading(true)
    try {
      const result = await bulkDeletePermissions(bulkDeleteIds)
      toast.success(
        t('settings:permissions.toast.bulkDeleted', { count: result.deleted })
      )
      setBulkDeleteIds([])
      bulkDeleteTable?.resetRowSelection()
      setBulkDeleteTable(null)
      await invalidatePermissionQueries()
    } catch (err) {
      toast.error(
        getErrorMessage(err, t('settings:permissions.toast.deleteError'))
      )
    } finally {
      setBulkDeleteLoading(false)
    }
  }

  const handleOpenBulkDelete = (table: Table<Permission>) => {
    const ids = table
      .getSelectedRowModel()
      .rows.map((row) => row.original.m_permissions_id)
    if (ids.length === 0) return

    if (ids.length > 100) {
      toast.error(t('settings:permissions.confirm.maxBulkLimit'))
      return
    }

    setBulkDeleteTable(table)
    setBulkDeleteIds(ids)
  }

  return (
    <Main>
      <BasicPage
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
      >
        {!canView ? (
          <SettingsNoPermissionCard
            message={t('settings:permissions.noPermission')}
          />
        ) : isError && !hasData ? (
          <SettingsLoadErrorCard
            title={t('settings:permissions.loadErrorTitle')}
            description={getErrorMessage(
              error,
              t('settings:permissions.loadError')
            )}
            isFetching={isFetching}
            onRetry={() => void refetch()}
          />
        ) : (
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
                    <KeyRound />
                  </EmptyMedia>
                  <EmptyTitle>
                    {t('settings:permissions.emptyTitle')}
                  </EmptyTitle>
                  <EmptyDescription>
                    {t('settings:permissions.emptyDesc')}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          />
        )}

        <PermissionFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          mode={formMode}
          permission={selectedPermission}
          onSaved={invalidatePermissionQueries}
        />

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          title={t('settings:permissions.confirm.deleteTitle')}
          desc={t('settings:permissions.confirm.deleteDesc', {
            name: deleteTarget?.name ?? deleteTarget?.code ?? '',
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
          title={t('settings:permissions.confirm.bulkDeleteTitle')}
          desc={t('settings:permissions.confirm.bulkDeleteDesc', {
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

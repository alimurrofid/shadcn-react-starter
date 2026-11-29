import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { Table } from '@tanstack/react-table'
import { Plus, Shield, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Role } from '@/types/api'
import type { FormDialogMode } from '@/types/ui'
import { getErrorMessage } from '@/api/errors'
import { queryKeys } from '@/api/query-keys'
import { bulkDeleteRoles, deleteRole, listRoles } from '@/api/services/roles'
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
import { RoleFormDialog } from './components/role-form-dialog'
import { createRoleColumns } from './data/columns'

const ROLE_SORT_FIELDS = [
  'code',
  'name',
  'description',
  'is_active',
  'created_at',
] as const

export function RolesPage() {
  const { t } = useTranslation(['settings', 'common'])
  const queryClient = useQueryClient()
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
    queryFn: () => listRoles(query),
    enabled: canView,
    placeholderData: keepPreviousData,
  })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<FormDialogMode>('create')
  const [selectedRole, setSelectedRole] = useState<Role | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [bulkDeleteIds, setBulkDeleteIds] = useState<number[]>([])
  const [bulkDeleteTable, setBulkDeleteTable] = useState<Table<Role> | null>(
    null
  )
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false)

  const roles = data?.data ?? []
  const total = data?.meta.total ?? 0
  const hasData = Boolean(data)

  const serverPagination = useMemo(
    () => createServerPagination(state, total, setPage, setPageSize),
    [setPage, setPageSize, state, total]
  )

  const invalidateRoleQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.rolePermissions.all,
      }),
      queryClient.invalidateQueries({ queryKey: queryKeys.userAccess.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary }),
    ])
  }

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
        onDelete: (role) => setDeleteTarget(role),
      }),
    [canDelete, canUpdate, t]
  )

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteLoading) return
    setDeleteLoading(true)
    try {
      await deleteRole(deleteTarget.m_roles_id)
      toast.success(t('settings:roles.toast.deleted'))
      setDeleteTarget(null)
      await invalidateRoleQueries()
    } catch (err) {
      toast.error(getErrorMessage(err, t('settings:roles.toast.deleteError')))
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleConfirmBulkDelete = async () => {
    if (bulkDeleteIds.length === 0 || bulkDeleteLoading) return
    setBulkDeleteLoading(true)
    try {
      const result = await bulkDeleteRoles(bulkDeleteIds)
      toast.success(
        t('settings:roles.toast.bulkDeleted', { count: result.deleted })
      )
      setBulkDeleteIds([])
      bulkDeleteTable?.resetRowSelection()
      setBulkDeleteTable(null)
      await invalidateRoleQueries()
    } catch (err) {
      toast.error(getErrorMessage(err, t('settings:roles.toast.deleteError')))
    } finally {
      setBulkDeleteLoading(false)
    }
  }

  const handleOpenBulkDelete = (table: Table<Role>) => {
    const selected = table.getSelectedRowModel().rows.map((row) => row.original)
    if (selected.length === 0) return

    if (selected.some((item) => item.is_super_admin)) {
      toast.error(t('settings:roles.confirm.bulkSuperAdminProtected'))
      return
    }
    if (selected.length > 100) {
      toast.error(t('settings:roles.confirm.maxBulkLimit'))
      return
    }

    setBulkDeleteTable(table)
    setBulkDeleteIds(selected.map((item) => item.m_roles_id))
  }

  return (
    <Main>
      <BasicPage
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
      >
        {!canView ? (
          <SettingsNoPermissionCard
            message={t('settings:roles.noPermission')}
          />
        ) : isError && !hasData ? (
          <SettingsLoadErrorCard
            title={t('settings:roles.loadErrorTitle')}
            description={getErrorMessage(error, t('settings:roles.loadError'))}
            isFetching={isFetching}
            onRetry={() => void refetch()}
          />
        ) : (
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
        )}

        <RoleFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          mode={formMode}
          role={selectedRole}
          onSaved={invalidateRoleQueries}
        />

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          title={t('settings:roles.confirm.deleteTitle')}
          desc={t('settings:roles.confirm.deleteDesc', {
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
            }
          }}
          title={t('settings:roles.confirm.bulkDeleteTitle')}
          desc={t('settings:roles.confirm.bulkDeleteDesc', {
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

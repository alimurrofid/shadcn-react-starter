import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { AlertTriangle, RefreshCw, ShieldCheck } from 'lucide-react'
import type { RolePermissionSummary } from '@/types/api'
import { queryKeys } from '@/api/query-keys'
import { listRolePermissionsTable } from '@/api/services/access'
import { listAllPermissions } from '@/api/services/permissions'
import { useAuthStore } from '@/stores/auth-store'
import { getErrorMessage } from '@/lib/error-message'
import {
  createServerPagination,
  useServerDataTable,
} from '@/hooks/use-server-data-table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { DataTable, DataTableToolbar } from '@/components/data-table'
import { ResourceListPage } from '@/components/resource-list/resource-list-page'
import { RolePermissionsDialog } from './components/role-permissions-dialog'
import { RolePermissionsViewDialog } from './components/role-permissions-view-dialog'
import { createRolePermissionColumns } from './data/columns'

const ROLE_PERMISSION_SORT_FIELDS = [
  'code',
  'name',
  'is_active',
  'is_super_admin',
  'permissions_count',
  'users_count',
  'created_at',
] as const

export function RolePermissionsPage() {
  const { t } = useTranslation(['settings', 'common'])
  const canView = useAuthStore((state) =>
    state.hasPermission('settings.role-permissions.view')
  )
  const canUpdate = useAuthStore((state) =>
    state.hasPermission('settings.role-permissions.update')
  )
  const canViewPermissions = useAuthStore((state) =>
    state.hasPermission('settings.permissions.view')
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
    defaultSort: 'name',
    defaultDir: 'asc',
    allowedSorts: ROLE_PERMISSION_SORT_FIELDS,
    columnTypes: {
      permissions_count: 'number',
      users_count: 'number',
      is_active: 'boolean',
      is_super_admin: 'boolean',
    },
  })

  const { data, error, isError, isFetching, isPending, refetch } = useQuery({
    queryKey: queryKeys.rolePermissions.list(query),
    queryFn: ({ signal }) => listRolePermissionsTable(query, signal),
    enabled: canView,
    placeholderData: keepPreviousData,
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

  const [dialogOpen, setDialogOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [selectedRole, setSelectedRole] =
    useState<RolePermissionSummary | null>(null)

  const roles = data?.data ?? []
  const total = data?.meta.total ?? 0
  const permissions = permissionsData ?? []
  const hasData = Boolean(data)

  const serverPagination = useMemo(
    () => createServerPagination(state, total, setPage, setPageSize),
    [setPage, setPageSize, state, total]
  )

  const columns = useMemo(
    () =>
      createRolePermissionColumns({
        t,
        canUpdate,
        onView: (role) => {
          setSelectedRole(role)
          setViewOpen(true)
        },
        onEdit: (role) => {
          setSelectedRole(role)
          setDialogOpen(true)
        },
      }),
    [canUpdate, t]
  )

  return (
    <ResourceListPage
      title={t('rolePermissions.title')}
      description={t('rolePermissions.description')}
      canView={canView}
      noPermissionMessage={t('rolePermissions.noPermission')}
      isError={isError}
      hasData={hasData}
      errorTitle={t('rolePermissions.loadErrorTitle')}
      errorDescription={getErrorMessage(error, t('rolePermissions.loadError'))}
      retryLabel={t('common:actions.retry')}
      isFetching={isFetching}
      onRetry={() => void refetch()}
      dialogs={
        <>
          <RolePermissionsViewDialog
            open={viewOpen}
            onOpenChange={setViewOpen}
            role={selectedRole}
            permissions={permissions}
          />

          <RolePermissionsDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            role={selectedRole}
            permissions={permissions}
          />
        </>
      }
    >
      {!canViewPermissions ? (
        <Alert className='mb-4'>
          <AlertTriangle className='size-4' />
          <AlertDescription>
            {t('rolePermissions.permissionsNoPermission')}
          </AlertDescription>
        </Alert>
      ) : isPermissionsError ? (
        <Alert variant='destructive' className='mb-4'>
          <AlertTriangle className='size-4' />
          <AlertDescription className='flex flex-wrap items-center justify-between gap-3'>
            <span>{t('rolePermissions.permissionsLoadError')}</span>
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
            searchPlaceholder={t('rolePermissions.searchPlaceholder')}
          />
        )}
        empty={() => (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant='icon'>
                <ShieldCheck />
              </EmptyMedia>
              <EmptyTitle>{t('rolePermissions.emptyTitle')}</EmptyTitle>
              <EmptyDescription>
                {t('rolePermissions.emptyDesc')}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      />
    </ResourceListPage>
  )
}

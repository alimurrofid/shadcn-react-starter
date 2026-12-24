import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { AlertTriangle, RefreshCw, UserCog } from 'lucide-react'
import type { UserAccess } from '@/types/api'
import { queryKeys } from '@/api/query-keys'
import { listUserAccess } from '@/api/services/access'
import { listAllPermissions } from '@/api/services/permissions'
import { listAllRoles } from '@/api/services/roles'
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
import { UserDirectPermissionDialog } from './components/user-direct-permission-dialog'
import { UserRoleDialog } from './components/user-role-dialog'
import { createUserAccessColumns } from './data/columns'

const USER_ACCESS_SORT_FIELDS = [
  'name',
  'username',
  'roles',
  'direct_permissions',
  'created_at',
] as const

export function UserAccessPage() {
  const { t } = useTranslation(['settings', 'common'])
  const canView = useAuthStore((state) =>
    state.hasPermission('settings.user-access.view')
  )
  const canUpdate = useAuthStore((state) =>
    state.hasPermission('settings.user-access.update')
  )
  const canViewRoles = useAuthStore((state) =>
    state.hasPermission('settings.roles.view')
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
    defaultSort: 'created_at',
    defaultDir: 'desc',
    allowedSorts: USER_ACCESS_SORT_FIELDS,
    columnTypes: {
      direct_permissions: 'number',
    },
  })

  const { data, error, isError, isFetching, isPending, refetch } = useQuery({
    queryKey: queryKeys.userAccess.list(query),
    queryFn: ({ signal }) => listUserAccess(query, signal),
    enabled: canView,
    placeholderData: keepPreviousData,
  })

  const {
    data: rolesData,
    isError: isRolesError,
    isFetching: isRolesFetching,
    refetch: refetchRoles,
  } = useQuery({
    queryKey: queryKeys.roles.options,
    queryFn: ({ signal }) => listAllRoles(5, signal),
    enabled: canView && canViewRoles,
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

  const [roleDialogOpen, setRoleDialogOpen] = useState(false)
  const [permissionDialogOpen, setPermissionDialogOpen] = useState(false)
  const [selectedUserAccess, setSelectedUserAccess] =
    useState<UserAccess | null>(null)

  const users = data?.data ?? []
  const total = data?.meta.total ?? 0
  const hasData = Boolean(data)
  const roles = rolesData ?? []
  const permissions = permissionsData ?? []

  const serverPagination = useMemo(
    () => createServerPagination(state, total, setPage, setPageSize),
    [setPage, setPageSize, state, total]
  )

  const columns = useMemo(
    () =>
      createUserAccessColumns({
        t,
        canUpdate,
        onManageRoles: (item) => {
          setSelectedUserAccess(item)
          setRoleDialogOpen(true)
        },
        onManagePermissions: (item) => {
          setSelectedUserAccess(item)
          setPermissionDialogOpen(true)
        },
      }),
    [canUpdate, t]
  )

  return (
    <ResourceListPage
      title={t('userAccess.title')}
      description={t('userAccess.description')}
      canView={canView}
      noPermissionMessage={t('userAccess.noPermission')}
      isError={isError}
      hasData={hasData}
      errorTitle={t('userAccess.loadErrorTitle')}
      errorDescription={getErrorMessage(error, t('userAccess.loadError'))}
      retryLabel={t('common:actions.retry')}
      isFetching={isFetching}
      onRetry={() => void refetch()}
      dialogs={
        <>
          <UserRoleDialog
            open={roleDialogOpen}
            onOpenChange={setRoleDialogOpen}
            userAccess={selectedUserAccess}
            roles={roles}
          />

          <UserDirectPermissionDialog
            open={permissionDialogOpen}
            onOpenChange={setPermissionDialogOpen}
            userAccess={selectedUserAccess}
            permissions={permissions}
          />
        </>
      }
    >
      {(!canViewRoles || isRolesError) && (
        <Alert
          variant={isRolesError ? 'destructive' : 'default'}
          className='mb-4'
        >
          <AlertTriangle className='size-4' />
          <AlertDescription className='flex flex-wrap items-center justify-between gap-3'>
            <span>
              {!canViewRoles
                ? t('userAccess.rolesNoPermission')
                : t('userAccess.rolesLoadError')}
            </span>
            {canViewRoles && isRolesError && (
              <Button
                type='button'
                variant='outline'
                size='sm'
                disabled={isRolesFetching}
                onClick={() => void refetchRoles()}
              >
                <RefreshCw
                  className={`mr-2 size-3.5 ${isRolesFetching ? 'animate-spin' : ''}`}
                />
                {t('common:actions.retry')}
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {(!canViewPermissions || isPermissionsError) && (
        <Alert
          variant={isPermissionsError ? 'destructive' : 'default'}
          className='mb-4'
        >
          <AlertTriangle className='size-4' />
          <AlertDescription className='flex flex-wrap items-center justify-between gap-3'>
            <span>
              {!canViewPermissions
                ? t('userAccess.permissionsNoPermission')
                : t('userAccess.permissionsLoadError')}
            </span>
            {canViewPermissions && isPermissionsError && (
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
            )}
          </AlertDescription>
        </Alert>
      )}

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
            searchPlaceholder={t('userAccess.searchPlaceholder')}
          />
        )}
        empty={() => (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant='icon'>
                <UserCog />
              </EmptyMedia>
              <EmptyTitle>{t('userAccess.emptyTitle')}</EmptyTitle>
              <EmptyDescription>{t('userAccess.emptyDesc')}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      />
    </ResourceListPage>
  )
}

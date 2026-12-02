import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { UserCog } from 'lucide-react'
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

  const { data: rolesData } = useQuery({
    queryKey: queryKeys.roles.options,
    queryFn: ({ signal }) => listAllRoles(5, signal),
    enabled: canView,
  })

  const { data: permissionsData } = useQuery({
    queryKey: queryKeys.permissions.options,
    queryFn: ({ signal }) => listAllPermissions(5, signal),
    enabled: canView,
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

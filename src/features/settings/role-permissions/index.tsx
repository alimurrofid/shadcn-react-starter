import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { ShieldCheck } from 'lucide-react'
import type { RolePermissionSummary } from '@/types/api'
import { queryKeys } from '@/api/query-keys'
import { listRolePermissions } from '@/api/services/access'
import { listAllPermissions } from '@/api/services/permissions'
import { useAuthStore } from '@/stores/auth-store'
import { getErrorMessage } from '@/lib/error-message'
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

export function RolePermissionsPage() {
  const { t } = useTranslation(['settings', 'common'])
  const canView = useAuthStore((state) =>
    state.hasPermission('settings.role-permissions.view')
  )
  const canUpdate = useAuthStore((state) =>
    state.hasPermission('settings.role-permissions.update')
  )

  const { data, error, isError, isFetching, isPending, refetch } = useQuery({
    queryKey: queryKeys.rolePermissions.all,
    queryFn: ({ signal }) => listRolePermissions(signal),
    enabled: canView,
  })

  const { data: permissionsData } = useQuery({
    queryKey: queryKeys.permissions.options,
    queryFn: ({ signal }) => listAllPermissions(5, signal),
    enabled: canView,
  })

  const [dialogOpen, setDialogOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [selectedRole, setSelectedRole] =
    useState<RolePermissionSummary | null>(null)

  const roles = data ?? []
  const permissions = permissionsData ?? []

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
      hasData={Boolean(data)}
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
      <DataTable
        columns={columns}
        data={roles}
        loading={isPending}
        fetching={isFetching && !isPending}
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

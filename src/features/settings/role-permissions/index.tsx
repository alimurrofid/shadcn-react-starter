import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ShieldCheck } from 'lucide-react'
import type { RolePermissionSummary } from '@/types/api'
import { getErrorMessage } from '@/api/errors'
import { queryKeys } from '@/api/query-keys'
import { listRolePermissions } from '@/api/services/access'
import { listAllPermissions } from '@/api/services/permissions'
import { useAuthStore } from '@/stores/auth-store'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { DataTable, DataTableToolbar } from '@/components/data-table'
import { BasicPage } from '@/components/global-layout/basic-page'
import { Main } from '@/components/layout/main'
import {
  SettingsLoadErrorCard,
  SettingsNoPermissionCard,
} from '../components/settings-states'
import { RolePermissionsDialog } from './components/role-permissions-dialog'
import { RolePermissionsViewDialog } from './components/role-permissions-view-dialog'
import { createRolePermissionColumns } from './data/columns'

export function RolePermissionsPage() {
  const { t } = useTranslation('settings')
  const queryClient = useQueryClient()
  const canView = useAuthStore((state) =>
    state.hasPermission('settings.role-permissions.view')
  )
  const canUpdate = useAuthStore((state) =>
    state.hasPermission('settings.role-permissions.update')
  )

  const { data, error, isError, isFetching, isPending, refetch } = useQuery({
    queryKey: queryKeys.rolePermissions.all,
    queryFn: listRolePermissions,
    enabled: canView,
  })

  const { data: permissionsData } = useQuery({
    queryKey: queryKeys.permissions.options,
    queryFn: () => listAllPermissions(),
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

  const handleSaved = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.rolePermissions.all,
      }),
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.userAccess.all }),
    ])
  }

  return (
    <Main>
      <BasicPage
        title={t('rolePermissions.title')}
        description={t('rolePermissions.description')}
      >
        {!canView ? (
          <SettingsNoPermissionCard
            message={t('rolePermissions.noPermission')}
          />
        ) : isError ? (
          <SettingsLoadErrorCard
            title={t('rolePermissions.loadErrorTitle')}
            description={getErrorMessage(error, t('rolePermissions.loadError'))}
            isFetching={isFetching}
            onRetry={() => void refetch()}
          />
        ) : (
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
        )}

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
          onSaved={handleSaved}
        />
      </BasicPage>
    </Main>
  )
}

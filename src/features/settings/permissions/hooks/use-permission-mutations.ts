import { useTranslation } from 'react-i18next'
import type {
  CreatePermissionRequest,
  Permission,
  UpdatePermissionRequest,
} from '@/types/api'
import { queryKeys } from '@/api/query-keys'
import {
  bulkDeletePermissions,
  createPermission,
  deletePermission,
  updatePermission,
} from '@/api/services/permissions'
import { refreshAuthContextSafely, useAuthStore } from '@/stores/auth-store'
import { useResourceMutations } from '@/hooks/use-resource-mutations'

export function usePermissionMutations() {
  const { t } = useTranslation('settings')
  const refreshMe = useAuthStore((state) => state.refreshMe)

  return useResourceMutations<
    Permission,
    CreatePermissionRequest,
    UpdatePermissionRequest
  >({
    create: createPermission,
    update: updatePermission,
    remove: deletePermission,
    bulkRemove: bulkDeletePermissions,
    invalidateKeys: [
      queryKeys.permissions.all,
      queryKeys.roles.all,
      queryKeys.rolePermissions.all,
      queryKeys.userAccess.all,
      queryKeys.users.all,
      queryKeys.menus.all,
      queryKeys.dashboard.summary,
    ],
    messages: {
      created: t('permissions.toast.created'),
      updated: t('permissions.toast.updated'),
      deleted: t('permissions.toast.deleted'),
      bulkDeleted: (count) => t('permissions.toast.bulkDeleted', { count }),
    },
    afterInvalidate: () => refreshAuthContextSafely(refreshMe, 'permissions'),
  })
}

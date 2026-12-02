import { useTranslation } from 'react-i18next'
import type { CreateRoleRequest, Role, UpdateRoleRequest } from '@/types/api'
import { queryKeys } from '@/api/query-keys'
import {
  bulkDeleteRoles,
  createRole,
  deleteRole,
  updateRole,
} from '@/api/services/roles'
import { useResourceMutations } from '@/hooks/use-resource-mutations'

export function useRoleMutations() {
  const { t } = useTranslation('settings')

  return useResourceMutations<Role, CreateRoleRequest, UpdateRoleRequest>({
    create: createRole,
    update: updateRole,
    remove: deleteRole,
    bulkRemove: bulkDeleteRoles,
    invalidateKeys: [
      queryKeys.roles.all,
      queryKeys.rolePermissions.all,
      queryKeys.userAccess.all,
      queryKeys.dashboard.summary,
    ],
    messages: {
      created: t('roles.toast.created'),
      updated: t('roles.toast.updated'),
      deleted: t('roles.toast.deleted'),
      bulkDeleted: (count) => t('roles.toast.bulkDeleted', { count }),
    },
  })
}

import { useTranslation } from 'react-i18next'
import type {
  CreateUserRequest,
  UpdateUserRequest,
  UserDetail,
} from '@/types/api'
import { queryKeys } from '@/api/query-keys'
import {
  bulkDeleteUsers,
  createUser,
  deleteUser,
  updateUser,
} from '@/api/services/users'
import { useResourceMutations } from '@/hooks/use-resource-mutations'

export function useUserMutations() {
  const { t } = useTranslation('settings')

  return useResourceMutations<UserDetail, CreateUserRequest, UpdateUserRequest>(
    {
      create: createUser,
      update: updateUser,
      remove: deleteUser,
      bulkRemove: bulkDeleteUsers,
      invalidateKeys: [
        queryKeys.users.all,
        queryKeys.userAccess.all,
        queryKeys.roles.all,
        queryKeys.dashboard.summary,
      ],
      messages: {
        created: t('users.toast.created'),
        updated: t('users.toast.updated'),
        deleted: t('users.toast.deleted'),
        bulkDeleted: (count) => t('users.toast.bulkDeleted', { count }),
      },
    }
  )
}

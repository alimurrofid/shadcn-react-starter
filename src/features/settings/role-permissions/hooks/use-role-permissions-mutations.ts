import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { queryKeys } from '@/api/query-keys'
import { setRolePermissions } from '@/api/services/access'
import { refreshAuthContextSafely, useAuthStore } from '@/stores/auth-store'

interface SetRolePermissionsVariables {
  roleId: number
  permissions: number[]
}

export function useSetRolePermissionsMutation() {
  const { t } = useTranslation('settings')
  const queryClient = useQueryClient()
  const refreshMe = useAuthStore((state) => state.refreshMe)

  return useMutation({
    mutationFn: ({ roleId, permissions }: SetRolePermissionsVariables) =>
      setRolePermissions(roleId, permissions),
    onSuccess: async () => {
      toast.success(t('rolePermissions.toast.updated'))
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.rolePermissions.all,
        }),
        queryClient.invalidateQueries({ queryKey: queryKeys.roles.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.userAccess.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
      ])
      await refreshAuthContextSafely(refreshMe, 'role-permissions')
    },
  })
}

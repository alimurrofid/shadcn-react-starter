import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { SetUserAccessRequest } from '@/types/api'
import { queryKeys } from '@/api/query-keys'
import { setUserAccess } from '@/api/services/access'
import { refreshAuthContextSafely, useAuthStore } from '@/stores/auth-store'

interface SetUserAccessVariables {
  userId: number
  payload: SetUserAccessRequest
  successMessage: string
}

export function useSetUserAccessMutation() {
  const queryClient = useQueryClient()
  const currentUserId = useAuthStore((state) => state.user?.m_users_id)
  const refreshMe = useAuthStore((state) => state.refreshMe)

  return useMutation({
    mutationFn: ({ userId, payload }: SetUserAccessVariables) =>
      setUserAccess(userId, payload),
    onSuccess: async (_data, variables) => {
      toast.success(variables.successMessage)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.userAccess.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.roles.all }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.users.detail(variables.userId),
        }),
      ])
      if (variables.userId === currentUserId) {
        await refreshAuthContextSafely(refreshMe, 'user-access')
      }
    },
  })
}

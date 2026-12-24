import { useTranslation } from 'react-i18next'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { ChangePasswordRequest, UpdateProfileRequest } from '@/types/api'
import { changePassword, updateProfile } from '@/api/services/auth'
import { refreshAuthContextSafely, useAuthStore } from '@/stores/auth-store'

export function useProfileMutations() {
  const { t } = useTranslation('settings')
  const refreshMe = useAuthStore((state) => state.refreshMe)

  const updateProfileMutation = useMutation({
    mutationFn: (payload: UpdateProfileRequest) => updateProfile(payload),
    onSuccess: async () => {
      await refreshAuthContextSafely(refreshMe, 'profile')
      toast.success(t('profile.updateSuccess'))
    },
  })

  const changePasswordMutation = useMutation({
    mutationFn: (payload: ChangePasswordRequest) => changePassword(payload),
    onSuccess: () => {
      toast.success(t('profile.passwordSuccess'))
    },
  })

  return {
    updateProfile: updateProfileMutation,
    changePassword: changePasswordMutation,
  }
}

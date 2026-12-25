import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import type { LoginRequest } from '@/types/api'
import { useAuthStore } from '@/stores/auth-store'
import { resolveHomePath } from '@/lib/home-path'
import { navigateToInternalUrl } from '@/lib/navigate'
import { sanitizeRedirect } from '@/lib/redirect'
import { LOGIN_PATH } from '@/constants/app'

/**
 * Convenience hook connecting `useAuthStore` session actions with router navigation and localized notifications.
 */
export function useAuth() {
  const navigate = useNavigate()
  const { t } = useTranslation('auth')
  const user = useAuthStore((state) => state.user)
  const permissions = useAuthStore((state) => state.permissions)
  const menus = useAuthStore((state) => state.menus)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isBootstrapping = useAuthStore((state) => state.isBootstrapping)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const hasAnyPermission = useAuthStore((state) => state.hasAnyPermission)
  const hasAllPermissions = useAuthStore((state) => state.hasAllPermissions)
  const storeLogin = useAuthStore((state) => state.login)
  const storeLogout = useAuthStore((state) => state.logout)
  const refreshMe = useAuthStore((state) => state.refreshMe)

  const login = useCallback(
    async (payload: LoginRequest, redirectTo?: string) => {
      const context = await storeLogin(payload)
      toast.success(t('signIn.success'))
      const fallbackHome = resolveHomePath({
        hasPermission: (permission) => context.permissions.includes(permission),
      })
      const target = sanitizeRedirect(redirectTo, fallbackHome)
      await navigateToInternalUrl(navigate, target, { replace: true })
      return context
    },
    [navigate, storeLogin, t]
  )

  const logout = useCallback(
    async (redirectCurrentHref?: string) => {
      // Capture fallback before logout clears permissions and menus.
      const fallbackHome = resolveHomePath(useAuthStore.getState())
      const safeRedirect = redirectCurrentHref
        ? sanitizeRedirect(redirectCurrentHref, fallbackHome)
        : undefined

      let logoutFailed = false
      try {
        await storeLogout()
      } catch {
        logoutFailed = true
      }

      if (logoutFailed) {
        toast.warning(t('logout.partialWarning'))
      } else {
        toast.success(t('logout.success'))
      }

      await navigate({
        to: LOGIN_PATH,
        search: safeRedirect ? { redirect: safeRedirect } : undefined,
        replace: true,
      })
    },
    [navigate, storeLogout, t]
  )

  return {
    user,
    permissions,
    menus,
    isAuthenticated,
    isBootstrapping,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    login,
    logout,
    refreshMe,
  }
}

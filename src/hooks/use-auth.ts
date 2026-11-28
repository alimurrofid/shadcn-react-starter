import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import type { LoginRequest } from '@/types/api'
import { useAuthStore } from '@/stores/auth-store'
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
      const target = sanitizeRedirect(redirectTo)
      if (target.includes('?') || target.includes('#')) {
        await navigate({ href: target, replace: true })
      } else {
        await navigate({ to: target as never, replace: true })
      }
      return context
    },
    [navigate, storeLogin, t]
  )

  const logout = useCallback(
    async (redirectCurrentHref?: string) => {
      await storeLogout()
      toast.success(t('logout.success'))
      const safeRedirect = redirectCurrentHref
        ? sanitizeRedirect(redirectCurrentHref)
        : undefined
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

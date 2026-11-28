import { Navigate } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'

const SETTINGS_ROUTE_CANDIDATES = [
  { to: '/settings/users', permission: 'settings.users.view' },
  { to: '/settings/roles', permission: 'settings.roles.view' },
  { to: '/settings/permissions', permission: 'settings.permissions.view' },
  {
    to: '/settings/role-permissions',
    permission: 'settings.role-permissions.view',
  },
  { to: '/settings/user-access', permission: 'settings.user-access.view' },
  { to: '/settings/menus', permission: 'settings.menus.view' },
] as const

export function SettingsIndexRedirect() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const target =
    SETTINGS_ROUTE_CANDIDATES.find((item) => hasPermission(item.permission))
      ?.to ?? '/settings/profile'

  return <Navigate to={target as never} replace />
}

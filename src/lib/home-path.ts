import { HOME_PATH } from '@/constants/app'

export const HOME_FALLBACK_PATH = '/settings/profile' as const

interface HomeCandidate {
  path: string
  permission: string
}

/**
 * Order defines the fallback landing page for authenticated users.
 * Mirrors the Angular starter navigation candidates.
 */
const HOME_CANDIDATES: readonly HomeCandidate[] = [
  { path: HOME_PATH, permission: 'dashboard.view' },
  { path: '/products', permission: 'products.view' },
  { path: '/settings/users', permission: 'settings.users.view' },
  { path: '/settings/roles', permission: 'settings.roles.view' },
  {
    path: '/settings/permissions',
    permission: 'settings.permissions.view',
  },
  {
    path: '/settings/role-permissions',
    permission: 'settings.role-permissions.view',
  },
  {
    path: '/settings/user-access',
    permission: 'settings.user-access.view',
  },
  { path: '/settings/menus', permission: 'settings.menus.view' },
]

interface PermissionChecker {
  hasPermission: (permission: string) => boolean
}

/**
 * Resolves a safe landing route for the current user instead of assuming that
 * every authenticated account has `dashboard.view`.
 */
export function resolveHomePath(auth: PermissionChecker): string {
  return (
    HOME_CANDIDATES.find((candidate) =>
      auth.hasPermission(candidate.permission)
    )?.path ?? HOME_FALLBACK_PATH
  )
}

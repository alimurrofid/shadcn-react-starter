import { redirect } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import { resolveHomePath } from '@/lib/home-path'
import { sanitizeRedirect } from '@/lib/redirect'
import { FORBIDDEN_PATH, LOGIN_PATH } from '@/constants/app'

function throwRedirectTarget(target: string): never {
  if (target.includes('?') || target.includes('#')) {
    throw redirect({ href: target, replace: true })
  }
  // Runtime target derived from a sanitized redirect parameter.
  throw redirect({ to: target as never, replace: true })
}

/**
 * Ensures the session is bootstrapped and authenticated before entering protected routes.
 */
export async function requireAuth(locationHref: string): Promise<void> {
  const ok = await useAuthStore.getState().bootstrap()
  const { isAuthenticated, networkFailure, authErrorStatus } =
    useAuthStore.getState()

  if (ok && isAuthenticated) return

  if (authErrorStatus === 403) {
    throw redirect({ to: FORBIDDEN_PATH, replace: true })
  }

  if (networkFailure) {
    throw redirect({ to: '/500', replace: true })
  }

  throw redirect({
    to: LOGIN_PATH,
    search: { redirect: sanitizeRedirect(locationHref) },
    replace: true,
  })
}

/**
 * Redirects already-authenticated users away from guest-only pages such as sign-in.
 */
export async function redirectIfAuthenticated(
  redirectTo?: string
): Promise<void> {
  await useAuthStore.getState().bootstrap()
  if (!useAuthStore.getState().isAuthenticated) return

  const fallbackHome = resolveHomePath(useAuthStore.getState())
  throwRedirectTarget(sanitizeRedirect(redirectTo, fallbackHome))
}

/**
 * Guard helper that verifies a single permission string inside a route `beforeLoad`.
 */
export function requirePermission(permission: string): void {
  if (!useAuthStore.getState().hasPermission(permission)) {
    throw redirect({ to: FORBIDDEN_PATH, replace: true })
  }
}

/**
 * Guard helper that allows entry if the user holds at least one of the listed permissions.
 */
export function requireAnyPermission(permissions: readonly string[]): void {
  if (!useAuthStore.getState().hasAnyPermission(permissions)) {
    throw redirect({ to: FORBIDDEN_PATH, replace: true })
  }
}

import { HOME_PATH, LOGIN_PATH } from '@/constants/app'

/**
 * Returns true when `raw` is a safe relative internal path (not protocol-relative or backslash-prefixed).
 */
export function isSafeInternalPath(raw: string): boolean {
  const trimmed = raw.trim()
  if (!trimmed.startsWith('/')) return false
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return false
  return true
}

/**
 * Validates a redirect target so open redirects to external origins or protocol-relative URLs
 * are rejected and replaced with a safe internal fallback route.
 */
export function sanitizeRedirect(
  raw: string | null | undefined,
  fallback: string = HOME_PATH
): string {
  if (!raw || typeof raw !== 'string') return fallback

  const trimmed = raw.trim()
  if (!isSafeInternalPath(trimmed)) return fallback
  if (
    trimmed === LOGIN_PATH ||
    trimmed.startsWith(`${LOGIN_PATH}?`) ||
    trimmed.startsWith(`${LOGIN_PATH}#`)
  ) {
    return fallback
  }

  return trimmed
}

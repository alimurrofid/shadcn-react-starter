import { HOME_PATH, LOGIN_PATH } from '@/constants/app'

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
  if (!trimmed.startsWith('/')) return fallback
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return fallback
  if (
    trimmed === LOGIN_PATH ||
    trimmed.startsWith(`${LOGIN_PATH}?`) ||
    trimmed.startsWith(`${LOGIN_PATH}#`)
  ) {
    return fallback
  }

  return trimmed
}

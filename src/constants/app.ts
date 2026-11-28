/**
 * Application-wide configuration defaults.
 * Consolidates small, cross-cutting config values across domains.
 */

// ── Pagination ────────────────────────────────────────────
export const DEFAULT_PAGE_SIZE = 10 as const
export const PAGE_SIZES = [10, 20, 50, 100] as const

// ── Appearance ────────────────────────────────────────────
/** Fallback when the browser has no saved preference (including private mode). */
export const DEFAULT_COLOR_MODE = 'dark' as const

// ── Routing ───────────────────────────────────────────────
export const HOME_PATH = '/dashboard' as const
export const LOGIN_PATH = '/auth/sign-in' as const
export const FORBIDDEN_PATH = '/403' as const

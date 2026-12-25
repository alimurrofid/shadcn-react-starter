import i18next from 'i18next'

/** Fallback locale used when no supported active i18n language is available. */
export const DEFAULT_FORMAT_LOCALE = 'id-ID' as const

const FORMAT_LOCALES: Record<string, string> = {
  en: 'en-US',
  id: 'id-ID',
}

/**
 * Reads the active i18next language directly without importing the app i18n
 * setup, avoiding initialization side effects and circular imports.
 */
export function resolveFormatLocale(explicitLocale?: string): string {
  if (explicitLocale) return explicitLocale

  const language = i18next.resolvedLanguage ?? i18next.language
  if (typeof language !== 'string') return DEFAULT_FORMAT_LOCALE

  const base = language.trim().toLowerCase().split(/[-_]/)[0] ?? ''
  return FORMAT_LOCALES[base] ?? DEFAULT_FORMAT_LOCALE
}

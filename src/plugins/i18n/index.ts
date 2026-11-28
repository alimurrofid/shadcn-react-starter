import enAuth from './locales/en/auth.json'
import enCommon from './locales/en/common.json'
import enDashboard from './locales/en/dashboard.json'
import enErrors from './locales/en/errors.json'
import enProducts from './locales/en/products.json'
import enSettings from './locales/en/settings.json'
import enTable from './locales/en/table.json'
import idAuth from './locales/id/auth.json'
import idCommon from './locales/id/common.json'
import idDashboard from './locales/id/dashboard.json'
import idErrors from './locales/id/errors.json'
import idProducts from './locales/id/products.json'
import idSettings from './locales/id/settings.json'
import idTable from './locales/id/table.json'

export const DEFAULT_LOCALE = 'id' as const
export const SUPPORTED_LOCALES = ['id', 'en'] as const
export const LOCALE_STORAGE_KEY = 'app-locale' as const

export type AppLocale = (typeof SUPPORTED_LOCALES)[number]

export const resources = {
  id: {
    common: idCommon,
    auth: idAuth,
    errors: idErrors,
    table: idTable,
    dashboard: idDashboard,
    products: idProducts,
    settings: idSettings,
  },
  en: {
    common: enCommon,
    auth: enAuth,
    errors: enErrors,
    table: enTable,
    dashboard: enDashboard,
    products: enProducts,
    settings: enSettings,
  },
} as const

function isSupportedLocale(value: unknown): value is AppLocale {
  return (
    typeof value === 'string' && SUPPORTED_LOCALES.includes(value as AppLocale)
  )
}

export function readStoredLocale(): AppLocale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY)
    return isSupportedLocale(raw) ? raw : DEFAULT_LOCALE
  } catch {
    return DEFAULT_LOCALE
  }
}

export function persistLocale(locale: AppLocale): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    // Ignore storage errors in private mode or constrained environments
  }
}

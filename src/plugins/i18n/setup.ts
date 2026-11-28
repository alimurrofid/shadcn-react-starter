import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import {
  type AppLocale,
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  persistLocale,
  readStoredLocale,
  resources,
} from './index'

function applyDocumentLang(locale: AppLocale): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale
  }
}

const initialLocale = readStoredLocale()
applyDocumentLang(initialLocale)

if (!i18next.isInitialized) {
  void i18next.use(initReactI18next).init({
    resources,
    lng: initialLocale,
    fallbackLng: DEFAULT_LOCALE,
    supportedLngs: [...SUPPORTED_LOCALES],
    defaultNS: 'common',
    ns: [
      'common',
      'auth',
      'errors',
      'table',
      'dashboard',
      'products',
      'settings',
    ],
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  })
}

export function setAppLocale(locale: AppLocale): AppLocale {
  persistLocale(locale)
  applyDocumentLang(locale)
  void i18next.changeLanguage(locale)
  return locale
}

export const i18n = i18next

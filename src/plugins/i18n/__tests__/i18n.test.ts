import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  readStoredLocale,
  resources,
} from '../index'
import { i18n, setAppLocale } from '../setup'

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = []
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      keys.push(...collectKeys(value as Record<string, unknown>, path))
    } else {
      keys.push(path)
    }
  }
  return keys.sort()
}

describe('i18n setup', () => {
  beforeEach(() => {
    window.localStorage.clear()
    setAppLocale(DEFAULT_LOCALE)
  })

  afterEach(() => {
    window.localStorage.clear()
    setAppLocale(DEFAULT_LOCALE)
  })

  it('defaults to Indonesian locale when storage is empty or invalid', () => {
    expect(DEFAULT_LOCALE).toBe('id')
    expect(readStoredLocale()).toBe('id')

    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'fr')
    expect(readStoredLocale()).toBe('id')
  })

  it('persists locale and updates i18n + document.documentElement.lang', async () => {
    setAppLocale('en')

    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    expect(i18n.language).toBe('en')
    expect(i18n.t('common:actions.save')).toBe('Save')

    setAppLocale('id')
    expect(i18n.language).toBe('id')
    expect(i18n.t('common:actions.save')).toBe('Simpan')
  })

  it('keeps identical translation keys across id and en for every namespace', () => {
    const idNamespaces = Object.keys(resources.id) as Array<
      keyof typeof resources.id
    >
    const enNamespaces = Object.keys(resources.en)

    expect(enNamespaces.sort()).toEqual([...idNamespaces].sort())

    for (const ns of idNamespaces) {
      const idKeys = collectKeys(resources.id[ns] as Record<string, unknown>)
      const enKeys = collectKeys(resources.en[ns] as Record<string, unknown>)
      expect(enKeys, `Mismatch in namespace "${ns}"`).toEqual(idKeys)
    }
  })
})

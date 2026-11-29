import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { LanguageChange } from './language-change'

describe('LanguageChange', () => {
  beforeEach(() => {
    window.localStorage.clear()
    setAppLocale(DEFAULT_LOCALE)
  })

  afterEach(() => {
    window.localStorage.clear()
    setAppLocale(DEFAULT_LOCALE)
  })

  it('switches language between id and en and persists selection', async () => {
    await render(
      <I18nextProvider i18n={i18n}>
        <LanguageChange />
      </I18nextProvider>
    )

    const trigger = page.getByRole('button', { name: 'Switch language' })
    await userEvent.click(trigger)
    await userEvent.click(page.getByRole('menuitem', { name: 'Indonesia' }))

    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('id')
    expect(document.documentElement.lang).toBe('id')
    expect(i18n.language).toBe('id')
    await expect
      .element(page.getByRole('button', { name: 'Ganti bahasa' }))
      .toBeInTheDocument()
  })
})

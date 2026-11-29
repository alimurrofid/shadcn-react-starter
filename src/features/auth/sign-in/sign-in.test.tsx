import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { useThemeStore } from '@/stores/theme-store'
import { SignIn } from './index'

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    useSearch: () => ({ redirect: undefined }),
  }
})

vi.mock('@/hooks/use-auth', () => ({
  useAuth: () => ({
    login: vi.fn(),
  }),
}))

describe('SignIn page layout', () => {
  beforeEach(() => {
    window.localStorage.clear()
    setAppLocale(DEFAULT_LOCALE)
    useThemeStore.getState().resetTheme()
  })

  afterEach(() => {
    window.localStorage.clear()
    setAppLocale(DEFAULT_LOCALE)
    useThemeStore.getState().resetTheme()
  })

  it('renders Vue-aligned card layout with top-right ThemeSwitch instead of LanguageChange', async () => {
    await render(
      <I18nextProvider i18n={i18n}>
        <SignIn />
      </I18nextProvider>
    )

    await expect
      .element(page.getByText('Starter Admin', { exact: true }))
      .toBeInTheDocument()
    await expect
      .element(page.getByText('Management Console'))
      .toBeInTheDocument()
    await expect
      .element(page.getByText('Sign In', { exact: true }).first())
      .toBeInTheDocument()
    await expect
      .element(
        page.getByText(
          'Enter your username and password to access the application.'
        )
      )
      .toBeInTheDocument()
    await expect
      .element(
        page.getByText(`\u00A9 ${new Date().getFullYear()} Starter Admin`)
      )
      .toBeInTheDocument()

    expect(
      document.querySelector('button[aria-label="Switch language"]')
    ).toBeNull()

    const themeButton = page.getByRole('button', { name: 'Color Mode' })
    await expect.element(themeButton).toBeInTheDocument()
    await userEvent.click(themeButton)
    await userEvent.click(page.getByRole('menuitem', { name: 'Dark' }))

    expect(useThemeStore.getState().colorMode).toBe('dark')
  })
})

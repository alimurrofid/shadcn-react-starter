import { I18nextProvider } from 'react-i18next'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { SignOutDialog } from './sign-out-dialog'

const mocks = vi.hoisted(() => ({
  logout: vi.fn(),
}))

const MOCK_HREF = '/dashboard?tab=1'

vi.mock('@/hooks/use-auth', () => ({
  useAuth: () => ({
    logout: mocks.logout,
  }),
}))

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    useLocation: () => ({ href: MOCK_HREF }),
  }
})

describe('SignOutDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setAppLocale(DEFAULT_LOCALE)
  })

  it('calls logout with current location when confirm is clicked', async () => {
    mocks.logout.mockResolvedValueOnce(undefined)

    const { getByRole } = await render(
      <I18nextProvider i18n={i18n}>
        <SignOutDialog open onOpenChange={vi.fn()} />
      </I18nextProvider>
    )

    await userEvent.click(getByRole('button', { name: /^Sign out$/i }))

    expect(mocks.logout).toHaveBeenCalledWith(MOCK_HREF)
  })

  it('does not call logout when cancel is clicked', async () => {
    const { getByRole } = await render(
      <I18nextProvider i18n={i18n}>
        <SignOutDialog open onOpenChange={vi.fn()} />
      </I18nextProvider>
    )

    await userEvent.click(getByRole('button', { name: /^Cancel$/i }))

    expect(mocks.logout).not.toHaveBeenCalled()
  })
})

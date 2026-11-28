import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { ForbiddenError } from '../forbidden'
import { GeneralError } from '../general-error'
import { MaintenanceError } from '../maintenance-error'
import { NotFoundError } from '../not-found-error'
import { SessionExpiredError } from '../session-expired-error'
import { UnauthorisedError } from '../unauthorized-error'

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  historyGo: vi.fn(),
}))

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    useNavigate: () => mocks.navigate,
    useRouter: () => ({
      history: {
        go: mocks.historyGo,
      },
    }),
  }
})

describe('Error pages', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setAppLocale(DEFAULT_LOCALE)
  })

  afterEach(() => {
    setAppLocale(DEFAULT_LOCALE)
  })

  it.each([
    {
      label: '401',
      Component: UnauthorisedError,
      heading: '401',
      expectedRoute: '/auth/sign-in',
      expectedPrimary: 'Masuk',
    },
    {
      label: '403',
      Component: ForbiddenError,
      heading: '403',
      expectedRoute: '/dashboard',
      expectedPrimary: 'Kembali ke Beranda',
    },
    {
      label: '404',
      Component: NotFoundError,
      heading: '404',
      expectedRoute: '/dashboard',
      expectedPrimary: 'Kembali ke Beranda',
    },
    {
      label: '419',
      Component: SessionExpiredError,
      heading: '419',
      expectedRoute: '/auth/sign-in',
      expectedPrimary: 'Masuk Kembali',
    },
  ])(
    'renders localized $label error page and navigates from primary button',
    async ({ Component, heading, expectedRoute, expectedPrimary }) => {
      const screen = await render(
        <I18nextProvider i18n={i18n}>
          <Component />
        </I18nextProvider>
      )

      await expect
        .element(screen.getByRole('heading', { name: heading }))
        .toBeInTheDocument()
      const primaryButton = screen.getByRole('button', {
        name: expectedPrimary,
      })
      await userEvent.click(primaryButton)
      expect(mocks.navigate).toHaveBeenCalledWith(
        expect.objectContaining({ to: expectedRoute })
      )
    }
  )

  it('renders 500 minimal mode without code or buttons and 503 with English translation', async () => {
    const minimalScreen = await render(
      <I18nextProvider i18n={i18n}>
        <GeneralError minimal />
      </I18nextProvider>
    )
    expect(minimalScreen.container.querySelector('h1')).toBeNull()
    expect(minimalScreen.container.querySelectorAll('button')).toHaveLength(0)

    setAppLocale('en')
    const maintenanceScreen = await render(
      <I18nextProvider i18n={i18n}>
        <MaintenanceError />
      </I18nextProvider>
    )
    await expect
      .element(maintenanceScreen.getByRole('heading', { name: '503' }))
      .toBeInTheDocument()
    await expect
      .element(maintenanceScreen.getByText('Website Under Maintenance'))
      .toBeInTheDocument()
  })
})

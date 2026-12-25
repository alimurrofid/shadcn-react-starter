import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { useAuthStore } from '@/stores/auth-store'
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
    useAuthStore.setState({
      menus: [],
      permissions: [],
      isAuthenticated: false,
      logout: vi.fn().mockResolvedValue(undefined),
    })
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
      expectedPrimary: 'Sign In',
    },
    {
      label: '403',
      Component: ForbiddenError,
      heading: '403',
      expectedRoute: '/settings/profile',
      expectedPrimary: 'Open Profile',
    },
    {
      label: '404',
      Component: NotFoundError,
      heading: '404',
      expectedRoute: '/dashboard',
      expectedPrimary: 'Back to Home',
      permissions: ['dashboard.view'],
    },
    {
      label: '419',
      Component: SessionExpiredError,
      heading: '419',
      expectedRoute: '/auth/sign-in',
      expectedPrimary: 'Sign In Again',
    },
  ])(
    'renders localized $label error page and navigates from primary button',
    async ({
      Component,
      heading,
      expectedRoute,
      expectedPrimary,
      permissions,
    }) => {
      if (permissions) {
        useAuthStore.setState({ permissions })
      }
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

  it('redirects 403 primary action to first allowed menu route and offers Sign Out', async () => {
    const logoutMock = vi.fn().mockResolvedValue(undefined)
    useAuthStore.setState({
      isAuthenticated: true,
      logout: logoutMock,
      menus: [
        {
          m_menus_id: 2,
          code: 'products',
          name: 'Products',
          url: '/products',
          icon: 'Package',
          parent_id: null,
          sort_order: 1,
          permission_id: 2,
          permission_code: 'products.view',
          is_active: true,
          children: [],
        },
      ],
    })

    const screen = await render(
      <I18nextProvider i18n={i18n}>
        <ForbiddenError />
      </I18nextProvider>
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Go to Allowed Page' })
    )
    expect(mocks.navigate).toHaveBeenCalledWith(
      expect.objectContaining({ to: '/products', replace: true })
    )

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    await vi.waitFor(() => expect(logoutMock).toHaveBeenCalledOnce())
    expect(mocks.navigate).toHaveBeenCalledWith(
      expect.objectContaining({ to: '/auth/sign-in', replace: true })
    )
  })
})

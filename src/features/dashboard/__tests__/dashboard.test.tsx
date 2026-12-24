import { I18nextProvider } from 'react-i18next'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import * as dashboardService from '@/api/services/dashboard'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { useAuthStore } from '@/stores/auth-store'
import { Dashboard } from '../index'

vi.mock('@/api/services/dashboard', () => ({
  getDashboardSummary: vi.fn(),
}))

function createTestClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })
}

describe('Dashboard page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setAppLocale(DEFAULT_LOCALE)
    useAuthStore.setState({
      permissions: ['dashboard.view'],
      isAuthenticated: true,
    })
  })

  it('renders unauthorized state when dashboard.view permission is missing', async () => {
    useAuthStore.setState({ permissions: [] })

    await render(
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={createTestClient()}>
          <Dashboard />
        </QueryClientProvider>
      </I18nextProvider>
    )

    await expect
      .element(page.getByText('Access Restricted'))
      .toBeInTheDocument()
    expect(dashboardService.getDashboardSummary).not.toHaveBeenCalled()
  })

  it('shows error card with retry action and recovers when summary succeeds', async () => {
    vi.mocked(dashboardService.getDashboardSummary)
      .mockRejectedValueOnce(new Error('Network offline'))
      .mockResolvedValueOnce({
        products: { total: 30, active: 25 },
        users: { total: 3, active: 3 },
        roles: { total: 3 },
        permissions: { total: 25 },
        menus: { total: 9 },
      })

    await render(
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={createTestClient()}>
          <Dashboard />
        </QueryClientProvider>
      </I18nextProvider>
    )

    await expect
      .element(page.getByText('Failed to Load Data'))
      .toBeInTheDocument()
    await userEvent.click(page.getByRole('button', { name: 'Retry' }))

    await expect
      .element(page.getByText('25 active products'))
      .toBeInTheDocument()
    await expect.element(page.getByText('3 active users')).toBeInTheDocument()
    await expect.element(page.getByText('25 / 25')).not.toBeInTheDocument()
    await expect.element(page.getByText('9 / 9')).not.toBeInTheDocument()
  })
})

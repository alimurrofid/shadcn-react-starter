import { I18nextProvider } from 'react-i18next'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/styles/index.css'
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

  it('stacks chart and module summary by container width and avoids overflow', async () => {
    vi.mocked(dashboardService.getDashboardSummary).mockResolvedValueOnce({
      products: { total: 30, active: 25 },
      users: { total: 3, active: 3 },
      roles: { total: 3 },
      permissions: { total: 25 },
      menus: { total: 9 },
    })

    await page.viewport(375, 812)
    await render(
      <div className='@container/content w-full min-w-0'>
        <I18nextProvider i18n={i18n}>
          <QueryClientProvider client={createTestClient()}>
            <Dashboard />
          </QueryClientProvider>
        </I18nextProvider>
      </div>
    )

    await expect
      .element(page.getByText('Resource Distribution'))
      .toBeInTheDocument()
    await expect.element(page.getByText('Module Summary')).toBeInTheDocument()
    await expect.element(page.getByText('83.3%')).toBeInTheDocument()

    // Wait for lazy chart to render SVG
    await expect
      .poll(() => document.querySelector("[data-slot='chart'] svg"))
      .toBeTruthy()

    const getCards = () => {
      const chartCard = Array.from(
        document.querySelectorAll("[data-slot='card']")
      ).find((el) => el.textContent?.includes('Resource Distribution'))
      const summaryCard = Array.from(
        document.querySelectorAll("[data-slot='card']")
      ).find((el) => el.textContent?.includes('Module Summary'))
      return { chartCard, summaryCard }
    }

    // Mobile (375px): stacked vertically, no horizontal overflow, vertical bars with angled labels
    await expect
      .poll(() => {
        const { chartCard, summaryCard } = getCards()
        if (!chartCard || !summaryCard) return null
        const chartRect = chartCard.getBoundingClientRect()
        const summaryRect = summaryCard.getBoundingClientRect()
        const svg = document.querySelector("[data-slot='chart'] svg")
        const xAxisTexts = Array.from(
          document.querySelectorAll(
            '.recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value'
          )
        )
        const svgRect = svg?.getBoundingClientRect()
        const labelsWithinSvg =
          !!svgRect &&
          xAxisTexts.length === 5 &&
          xAxisTexts.every((el) => {
            const rect = el.getBoundingClientRect()
            return (
              rect.left >= svgRect.left - 1 &&
              rect.right <= svgRect.right + 1 &&
              rect.bottom <= svgRect.bottom + 1
            )
          })
        return {
          stacked: summaryRect.top >= chartRect.bottom,
          noOverflow: document.documentElement.scrollWidth <= window.innerWidth,
          xAxisFirstLabel: xAxisTexts[0]?.textContent,
          labelsWithinSvg,
        }
      })
      .toEqual({
        stacked: true,
        noOverflow: true,
        xAxisFirstLabel: 'Products',
        labelsWithinSvg: true,
      })

    // Wide container inside @container/content (1024px without sidebar): side by side
    await page.viewport(1024, 768)
    await expect
      .poll(() => {
        const { chartCard, summaryCard } = getCards()
        if (!chartCard || !summaryCard) return null
        const chartRect = chartCard.getBoundingClientRect()
        const summaryRect = summaryCard.getBoundingClientRect()
        const xAxisText = document.querySelector(
          '.recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-value'
        )?.textContent
        return {
          sideBySide: summaryRect.left > chartRect.left,
          noOverflow: document.documentElement.scrollWidth <= window.innerWidth,
          xAxisText,
        }
      })
      .toEqual({
        sideBySide: true,
        noOverflow: true,
        xAxisText: 'Products',
      })

    // Narrower content area (simulating 1024px viewport with expanded 256px sidebar): stacked again
    await page.viewport(760, 768)
    await expect
      .poll(() => {
        const { chartCard, summaryCard } = getCards()
        if (!chartCard || !summaryCard) return false
        const chartRect = chartCard.getBoundingClientRect()
        const summaryRect = summaryCard.getBoundingClientRect()
        return (
          summaryRect.top >= chartRect.bottom &&
          document.documentElement.scrollWidth <= window.innerWidth
        )
      })
      .toBe(true)

    await page.viewport(1280, 720)
  })
})

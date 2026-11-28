import { I18nextProvider } from 'react-i18next'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { useAuthStore } from '@/stores/auth-store'
import { SidebarProvider } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { UserCreatePage } from '@/features/settings/users/create'

const routerState = vi.hoisted(() => ({
  pathname: '/dashboard',
  navigate: vi.fn(),
}))

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    Link: ({
      to,
      children,
      ...rest
    }: {
      to: string
      children: React.ReactNode
      className?: string
      'aria-label'?: string
      onClick?: () => void
    }) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
    useNavigate: () => routerState.navigate,
    useLocation: () => ({ href: routerState.pathname }),
    useRouterState: <T,>(opts?: {
      select?: (state: { location: { pathname: string } }) => T
    }) => {
      const state = { location: { pathname: routerState.pathname } }
      return opts?.select ? opts.select(state) : (state as unknown as T)
    },
  }
})

const sampleMenus = [
  {
    m_menus_id: 1,
    code: 'dashboard',
    name: 'Dashboard',
    url: '/dashboard',
    icon: 'LayoutDashboard',
    parent_id: null,
    sort_order: 1,
    permission_id: 1,
    permission_code: 'dashboard.view',
    is_active: true,
    children: [],
  },
  {
    m_menus_id: 4,
    code: 'settings',
    name: 'Settings',
    url: null,
    icon: 'Settings',
    parent_id: null,
    sort_order: 2,
    permission_id: null,
    permission_code: null,
    is_active: true,
    children: [
      {
        m_menus_id: 5,
        code: 'settings.users',
        name: 'Users',
        url: '/settings/users',
        icon: 'Users',
        parent_id: 4,
        sort_order: 1,
        permission_id: 6,
        permission_code: 'settings.users.view',
        is_active: true,
        children: [],
      },
    ],
  },
]

describe('Shell navigation, breadcrumbs, and profile menu adjustments', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setAppLocale(DEFAULT_LOCALE)
    routerState.pathname = '/dashboard'
    useAuthStore.setState({
      isAuthenticated: true,
      user: {
        m_users_id: 1,
        name: 'Admin Utama',
        username: 'admin',
        email: 'admin@example.com',
        phone: null,
        address: null,
        is_active: true,
        last_login_at: null,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: null,
      },
      menus: sampleMenus,
      permissions: [
        'dashboard.view',
        'settings.users.view',
        'settings.users.create',
      ],
    })
  })

  it('places header search beside sidebar trigger and removes legacy shell clutter', async () => {
    await render(
      <I18nextProvider i18n={i18n}>
        <AuthenticatedLayout>
          <div>Dashboard Body</div>
        </AuthenticatedLayout>
      </I18nextProvider>
    )

    const sidebarTrigger = document.querySelector(
      '[data-slot="sidebar-trigger"]'
    )
    expect(document.querySelector('[data-sidebar="footer"]')).toBeNull()
    expect(sidebarTrigger).not.toBeNull()
    expect(
      document.querySelectorAll('[data-slot="sidebar-trigger"]').length
    ).toBe(1)
    expect(document.querySelector('nav[aria-label="Breadcrumb"]')).toBeNull()

    const searchButton = page.getByRole('button', { name: /Cari/ })
    await expect.element(searchButton).toBeInTheDocument()
    const headerActions = document.querySelector('header .ml-auto')
    expect(headerActions).not.toBeNull()
    expect(sidebarTrigger?.nextElementSibling).toBe(searchButton.element())
    expect(searchButton.element().nextElementSibling).toBe(headerActions)

    await expect
      .element(page.getByRole('button', { name: 'Pengaturan Tampilan' }))
      .toBeInTheDocument()
    await expect.element(page.getByText('Dashboard Body')).toBeInTheDocument()
  })

  it('renders AppSidebar without NavUser', async () => {
    await render(
      <I18nextProvider i18n={i18n}>
        <SidebarProvider defaultOpen>
          <AppSidebar />
        </SidebarProvider>
      </I18nextProvider>
    )

    expect(document.querySelector('[data-sidebar="footer"]')).toBeNull()
  })

  it('renders only Profile and Sign out items in ProfileDropdown', async () => {
    await render(
      <I18nextProvider i18n={i18n}>
        <ProfileDropdown />
      </I18nextProvider>
    )

    await userEvent.click(page.getByRole('button', { name: 'AU' }))

    await expect
      .element(page.getByRole('menuitem', { name: /Profil/ }))
      .toBeInTheDocument()
    await expect
      .element(page.getByRole('menuitem', { name: /Keluar/ }))
      .toBeInTheDocument()
    expect(document.body.textContent?.includes('Pengaturan')).toBe(false)
  })

  it('renders Breadcrumbs on user create page', async () => {
    routerState.pathname = '/settings/users/create'
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    await render(
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={client}>
          <UserCreatePage />
        </QueryClientProvider>
      </I18nextProvider>
    )

    const breadcrumb = document.querySelector('nav[aria-label="Breadcrumb"]')
    expect(breadcrumb).not.toBeNull()
    expect(breadcrumb?.textContent).toContain('Pengaturan')
    expect(breadcrumb?.textContent).toContain('Pengguna')
  })
})

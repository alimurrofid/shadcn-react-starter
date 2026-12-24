import { I18nextProvider } from 'react-i18next'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { useAuthStore } from '@/stores/auth-store'
import { SearchProvider } from '@/context/search-provider'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { Main } from '@/components/layout/main'
import { Checkbox } from '@/components/ui/checkbox'
import { SidebarProvider } from '@/components/ui/sidebar'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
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
    permission_id: 6,
    permission_code: 'settings.users.view',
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
    document.cookie = 'sidebar_state=true; path=/'
    setAppLocale(DEFAULT_LOCALE)
    routerState.pathname = '/dashboard'
    useAuthStore.setState({
      isAuthenticated: true,
      user: {
        m_users_id: 1,
        name: 'Main Admin',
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

  afterEach(async () => {
    vi.restoreAllMocks()
    document.cookie = 'sidebar_state=true; path=/'
    setAppLocale(DEFAULT_LOCALE)
    await page.viewport(414, 896)
  })

  it('places header search beside sidebar trigger, toggles sidebar icon, and keeps main full-width', async () => {
    await page.viewport(1280, 720)
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
    )

    await render(
      <I18nextProvider i18n={i18n}>
        <AuthenticatedLayout>
          <Main>
            <div>Dashboard Body</div>
          </Main>
        </AuthenticatedLayout>
      </I18nextProvider>
    )

    const sidebarTrigger = document.querySelector<HTMLButtonElement>(
      '[data-slot="sidebar-trigger"]'
    )
    const sidebarInset = document.querySelector('[data-slot="sidebar-inset"]')
    const main = document.querySelector('main')
    expect(document.querySelector('[data-sidebar="footer"]')).toBeNull()
    expect(sidebarTrigger).not.toBeNull()
    expect(sidebarTrigger?.getAttribute('aria-label')).toBe('Collapse sidebar')
    expect(
      sidebarTrigger?.querySelector('.lucide-panel-left-close')
    ).not.toBeNull()
    expect(sidebarTrigger?.querySelector('.lucide-panel-left-open')).toBeNull()
    expect(
      document.querySelectorAll('[data-slot="sidebar-trigger"]').length
    ).toBe(1)
    expect(sidebarInset?.className).toContain('min-w-0')
    expect(sidebarInset?.className).toContain('max-w-full')
    expect(main?.className).toContain('w-full')
    expect(main?.className).not.toContain('max-w-7xl')
    expect(document.querySelector('nav[aria-label="Breadcrumb"]')).toBeNull()

    const searchButton = page.getByRole('button', { name: /Search/ })
    await expect.element(searchButton).toBeInTheDocument()
    const headerActions = document.querySelector('header .ml-auto')
    expect(headerActions).not.toBeNull()
    expect(sidebarTrigger?.nextElementSibling).toBe(searchButton.element())
    expect(searchButton.element().nextElementSibling).toBe(headerActions)
    expect(searchButton.element().className).toContain('size-9')
    expect(searchButton.element().className).toContain('sm:w-48')
    const searchLabel = page.getByText('Search', { exact: true }).element()
    expect(searchLabel.className).toContain('hidden')
    expect(searchLabel.className).toContain('sm:inline')

    const kbdGroup = searchButton
      .element()
      .querySelector('[data-slot="kbd-group"]')
    expect(kbdGroup?.className.split(/\s+/)).toContain('hidden')
    expect(kbdGroup?.className.split(/\s+/)).not.toContain('inline-flex')
    expect(kbdGroup?.className).toContain('sm:inline-flex')
    const kbdTexts = Array.from(
      searchButton.element().querySelectorAll('[data-slot="kbd"]')
    ).map((el) => el.textContent)
    expect(kbdTexts).toEqual(['Ctrl', 'K'])

    await userEvent.click(sidebarTrigger!)
    expect(sidebarTrigger?.getAttribute('aria-label')).toBe('Expand sidebar')
    expect(
      sidebarTrigger?.querySelector('.lucide-panel-left-open')
    ).not.toBeNull()
    expect(sidebarTrigger?.querySelector('.lucide-panel-left-close')).toBeNull()
    expect(document.querySelector('main')?.className).not.toContain('max-w-7xl')

    await expect
      .element(page.getByRole('button', { name: 'Theme Settings' }))
      .toBeInTheDocument()
    await expect.element(page.getByText('Dashboard Body')).toBeInTheDocument()
  })

  it('shows command key badge on macOS search trigger', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
    )

    await render(
      <I18nextProvider i18n={i18n}>
        <SearchProvider>
          <Search />
        </SearchProvider>
      </I18nextProvider>
    )

    const kbdTexts = Array.from(
      document.querySelectorAll('[data-slot="kbd"]')
    ).map((el) => el.textContent)
    expect(kbdTexts).toEqual(['⌘', 'K'])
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

  it('applies theme primary styling classes to active and hovered sidebar menu icons', async () => {
    routerState.pathname = '/settings/users'
    await page.viewport(1280, 720)

    await render(
      <I18nextProvider i18n={i18n}>
        <SidebarProvider defaultOpen>
          <AppSidebar />
        </SidebarProvider>
      </I18nextProvider>
    )

    const activeSubButton = document.querySelector(
      '[data-slot="sidebar-menu-sub-button"][data-active="true"]'
    )
    expect(activeSubButton).not.toBeNull()
    expect(activeSubButton?.className).toContain(
      'data-[active=true]:[&>svg]:text-sidebar-primary'
    )
    expect(activeSubButton?.className).toContain(
      'hover:[&>svg]:text-sidebar-primary'
    )

    const dashboardButton = document.querySelector(
      '[data-slot="sidebar-menu-button"]'
    )
    expect(dashboardButton?.className).toContain(
      'data-[active=true]:[&>svg]:text-sidebar-primary'
    )
    expect(dashboardButton?.className).toContain(
      'hover:[&>svg]:text-sidebar-primary'
    )
  })

  it('renders name, username, and only Profile and Sign out items without keyboard shortcuts in ProfileDropdown', async () => {
    await page.viewport(1280, 720)
    await render(
      <I18nextProvider i18n={i18n}>
        <ProfileDropdown />
      </I18nextProvider>
    )

    const profileTrigger = page.getByRole('button', { name: /Main Admin/ })
    await expect.element(profileTrigger).toBeInTheDocument()
    expect(profileTrigger.element().textContent).toContain('Main Admin')
    expect(profileTrigger.element().textContent).toContain('admin')

    await userEvent.click(profileTrigger)

    await expect
      .element(page.getByRole('menuitem', { name: /Profile/ }))
      .toBeInTheDocument()
    await expect
      .element(page.getByRole('menuitem', { name: /Sign out/ }))
      .toBeInTheDocument()
    expect(
      document.querySelector('[data-slot="dropdown-menu-shortcut"]')
    ).toBeNull()
    expect(document.body.textContent?.includes('⇧⌘P')).toBe(false)
    expect(document.body.textContent?.includes('⇧⌘Q')).toBe(false)
    expect(document.body.textContent?.includes('Settings')).toBe(false)
  })

  it('renders Breadcrumbs without Home icon on user subpages and keeps Users clickable', async () => {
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
    expect(breadcrumb?.querySelector('.lucide-house')).toBeNull()
    expect(breadcrumb?.querySelector('a[aria-label="Home"]')).toBeNull()
    expect(breadcrumb?.textContent).toContain('Settings')
    expect(breadcrumb?.textContent).toContain('Users')
    expect(breadcrumb?.textContent).toContain('Create User')

    const usersLink = breadcrumb?.querySelector('a[href="/settings/users"]')
    expect(usersLink?.textContent).toBe('Users')

    setAppLocale('id')
    routerState.pathname = '/settings/users/42/edit'
    await render(
      <I18nextProvider i18n={i18n}>
        <Breadcrumbs current='Ubah Pengguna' />
      </I18nextProvider>
    )

    const editBreadcrumb = document.querySelectorAll(
      'nav[aria-label="Breadcrumb"]'
    )[1]
    expect(editBreadcrumb?.textContent).toContain('Pengaturan')
    expect(editBreadcrumb?.textContent).toContain('Pengguna')
    expect(editBreadcrumb?.textContent).toContain('Ubah Pengguna')
    expect(
      editBreadcrumb?.querySelector('a[href="/settings/users"]')?.textContent
    ).toBe('Pengguna')
  })

  it('uses square rounded-[4px] corners on Checkbox', async () => {
    await render(<Checkbox aria-label='Select item' />)

    const checkbox = document.querySelector('[data-slot="checkbox"]')
    expect(checkbox?.className).toContain('rounded-[4px]')
    expect(checkbox?.className).not.toContain('rounded-lg')
  })

  it('sets id="content" on Main and renders recursive depth-3 menu groups', async () => {
    await page.viewport(1280, 720)
    routerState.pathname = '/settings/nested/item'
    useAuthStore.setState({
      menus: [
        {
          m_menus_id: 1,
          code: 'settings',
          name: 'Settings',
          url: null,
          icon: 'Settings',
          parent_id: null,
          sort_order: 1,
          permission_id: 1,
          permission_code: 'settings.users.view',
          is_active: true,
          children: [
            {
              m_menus_id: 2,
              code: 'nested.group',
              name: 'Nested Group',
              url: null,
              icon: 'Folder',
              parent_id: 1,
              sort_order: 1,
              permission_id: 1,
              permission_code: 'settings.users.view',
              is_active: true,
              children: [
                {
                  m_menus_id: 3,
                  code: 'nested.item',
                  name: 'Nested Leaf',
                  url: '/settings/nested/item',
                  icon: 'File',
                  parent_id: 2,
                  sort_order: 1,
                  permission_id: 1,
                  permission_code: 'settings.users.view',
                  is_active: true,
                  children: [],
                },
              ],
            },
          ],
        },
      ],
    })

    await render(
      <I18nextProvider i18n={i18n}>
        <AuthenticatedLayout>
          <Main>
            <div>Body</div>
          </Main>
        </AuthenticatedLayout>
      </I18nextProvider>
    )

    expect(document.querySelector('main#content')).not.toBeNull()
    await expect.element(page.getByText('Nested Group')).toBeInTheDocument()
    await expect.element(page.getByText('Nested Leaf')).toBeInTheDocument()
  })
})

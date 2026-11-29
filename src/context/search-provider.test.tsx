import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import type { MenuNode } from '@/types/api'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { useAuthStore } from '@/stores/auth-store'
import { useThemeStore } from '@/stores/theme-store'
import { Search } from '@/components/search'
import { SearchProvider } from './search-provider'

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
}))

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    useNavigate: () => mocks.navigate,
  }
})

const testMenus: MenuNode[] = [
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
    name: 'Pengaturan',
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
        name: 'Pengguna',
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

async function renderCommandPalette() {
  return render(
    <I18nextProvider i18n={i18n}>
      <SearchProvider>
        <Search />
      </SearchProvider>
    </I18nextProvider>
  )
}

async function openPaletteViaShortcut(shortcut = '{Control>}k{/Control}') {
  await userEvent.keyboard(shortcut)
  await expect
    .element(page.getByPlaceholder('Ketik perintah atau cari...'))
    .toBeInTheDocument()
}

describe('SearchProvider and CommandMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    setAppLocale(DEFAULT_LOCALE)
    useThemeStore.getState().resetTheme()
    useAuthStore.setState({ menus: testMenus })
  })

  afterEach(() => {
    window.localStorage.clear()
    setAppLocale(DEFAULT_LOCALE)
    useAuthStore.setState({ menus: [] })
  })

  it('opens the command palette via Search button and Ctrl + K / Cmd + K', async () => {
    await renderCommandPalette()

    await userEvent.click(page.getByRole('button', { name: /Cari/i }))
    await expect
      .element(page.getByPlaceholder('Ketik perintah atau cari...'))
      .toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    await expect
      .element(page.getByPlaceholder('Ketik perintah atau cari...'))
      .not.toBeInTheDocument()

    await openPaletteViaShortcut('{Control>}k{/Control}')
    await userEvent.keyboard('{Escape}')
    await openPaletteViaShortcut('{Meta>}k{/Meta}')
  })

  it('navigates to top-level and nested menu items from the palette', async () => {
    await renderCommandPalette()
    await openPaletteViaShortcut()

    await userEvent.click(page.getByRole('option', { name: /Dashboard/i }))
    expect(mocks.navigate).toHaveBeenCalledWith({ to: '/dashboard' })
    await expect
      .element(page.getByPlaceholder('Ketik perintah atau cari...'))
      .not.toBeInTheDocument()

    await openPaletteViaShortcut()
    await userEvent.click(
      page.getByRole('option', { name: /Pengaturan \/ Pengguna/i })
    )
    expect(mocks.navigate).toHaveBeenCalledWith({ to: '/settings/users' })
  })

  it('applies theme mode and shows localized empty state on unmatched query', async () => {
    await renderCommandPalette()
    await openPaletteViaShortcut()

    await userEvent.click(page.getByRole('option', { name: 'Terang' }))
    expect(useThemeStore.getState().colorMode).toBe('light')

    await openPaletteViaShortcut()
    await userEvent.fill(
      page.getByPlaceholder('Ketik perintah atau cari...'),
      'zzzz-no-match'
    )
    await expect
      .element(page.getByText('Tidak ada hasil ditemukan.'))
      .toBeInTheDocument()
  })
})

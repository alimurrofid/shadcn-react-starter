import { I18nextProvider } from 'react-i18next'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { useSidebarConfigStore } from '@/stores/sidebar-config-store'
import { useThemeStore } from '@/stores/theme-store'
import { SIDEBAR_STORAGE_KEY, THEME_STORAGE_KEY } from '@/constants/themes'
import { SidebarProvider } from '@/components/ui/sidebar'
import { ConfigDrawer } from './config-drawer'

async function renderConfigDrawer(sidebarDefaultOpen = false) {
  return render(
    <I18nextProvider i18n={i18n}>
      <SidebarProvider defaultOpen={sidebarDefaultOpen}>
        <ConfigDrawer />
      </SidebarProvider>
    </I18nextProvider>
  )
}

describe('ConfigDrawer', () => {
  beforeEach(() => {
    window.localStorage.clear()
    setAppLocale(DEFAULT_LOCALE)
    useThemeStore.getState().resetTheme()
    useSidebarConfigStore.getState().resetSidebarConfig()
  })

  afterEach(() => {
    window.localStorage.clear()
    setAppLocale(DEFAULT_LOCALE)
    useThemeStore.getState().resetTheme()
    useSidebarConfigStore.getState().resetSidebarConfig()
  })

  it('opens the drawer and switches color mode and preset', async () => {
    await renderConfigDrawer()

    await userEvent.click(
      page.getByRole('button', { name: 'Pengaturan Tampilan' })
    )
    await expect.element(page.getByRole('dialog')).toBeInTheDocument()
    await expect
      .element(page.getByRole('heading', { name: 'Tampilan', exact: true }))
      .toBeInTheDocument()
    await expect
      .element(
        page.getByRole('heading', { name: 'Sidebar & Navigasi', exact: true })
      )
      .toBeInTheDocument()

    await userEvent.click(page.getByRole('radio', { name: 'Select terang' }))
    expect(document.documentElement.classList.contains('light')).toBe(true)
    expect(useThemeStore.getState().colorMode).toBe('light')

    const blueButton = page.getByRole('button', { name: 'Blue' })
    await userEvent.click(blueButton)
    expect(document.documentElement.classList.contains('theme-blue')).toBe(true)
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toContain('blue')
    expect(
      blueButton.element().querySelector('[data-slot="selection-check"]')
    ).not.toBeNull()
    expect(
      page
        .getByRole('button', { name: 'Red' })
        .element()
        .querySelector('[data-slot="selection-check"]')
    ).toBeNull()

    const radiusButton = page.getByRole('button', { name: '0.25' })
    await userEvent.click(radiusButton)
    expect(useThemeStore.getState().radius).toBe(0.25)
    expect(document.documentElement.style.getPropertyValue('--radius')).toBe(
      '0.25rem'
    )
    expect(
      radiusButton.element().querySelector('[data-slot="selection-check"]')
    ).not.toBeNull()
  })

  it('updates sidebar variant and menu mode with SVG previews and resets defaults', async () => {
    await renderConfigDrawer(true)

    await userEvent.click(
      page.getByRole('button', { name: 'Pengaturan Tampilan' })
    )

    expect(
      document.querySelector('[data-name="icon-menu-hover"]')
    ).not.toBeNull()
    expect(
      document.querySelector('[data-name="icon-menu-collapsible"]')
    ).not.toBeNull()
    expect(
      document.querySelector('[data-name="icon-menu-vercel"]')
    ).not.toBeNull()

    await userEvent.click(page.getByRole('radio', { name: 'Select floating' }))
    expect(useSidebarConfigStore.getState().variant).toBe('floating')

    await userEvent.click(page.getByRole('button', { name: '0.75' }))
    expect(useThemeStore.getState().radius).toBe(0.75)

    await userEvent.click(
      page.getByRole('radio', { name: 'Select bertingkat' })
    )
    expect(useSidebarConfigStore.getState().menuMode).toBe('vercel')
    expect(window.localStorage.getItem(SIDEBAR_STORAGE_KEY)).toContain('vercel')

    await userEvent.click(
      page.getByRole('button', { name: 'Reset Pengaturan' })
    )
    expect(useThemeStore.getState().theme).toBe('default')
    expect(useThemeStore.getState().radius).toBe(0.625)
    expect(useSidebarConfigStore.getState().menuMode).toBe('hover')
    expect(useSidebarConfigStore.getState().variant).toBe('inset')
  })
})

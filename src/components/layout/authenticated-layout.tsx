import { useCallback } from 'react'
import { Outlet } from '@tanstack/react-router'
import { useThemeStore } from '@/stores/theme-store'
import { getCookie } from '@/lib/cookies'
import { cn } from '@/lib/utils'
import { SearchProvider } from '@/context/search-provider'
import { useSystemThemeObserver } from '@/hooks/use-system-theme'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { ConfigDrawer } from '@/components/config-drawer'
import { ThemePopover } from '@/components/custom-theme/theme-popover'
import { LanguageChange } from '@/components/language-change'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { Header } from '@/components/layout/header'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { SkipToMain } from '@/components/skip-to-main'
import { ThemeSwitch } from '@/components/theme-switch'

interface AuthenticatedLayoutProps {
  children?: React.ReactNode
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const defaultOpen = getCookie('sidebar_state') !== 'false'
  const colorMode = useThemeStore((state) => state.colorMode)
  const syncDocumentTheme = useThemeStore((state) => state.syncDocumentTheme)

  const handleSystemChange = useCallback(() => {
    syncDocumentTheme()
  }, [syncDocumentTheme])

  useSystemThemeObserver(colorMode, handleSystemChange)

  return (
    <SearchProvider>
      <SidebarProvider defaultOpen={defaultOpen}>
        <SkipToMain />
        <AppSidebar />
        <SidebarInset
          className={cn(
            '@container/content',
            'has-data-[layout=fixed]:h-svh',
            'peer-data-[variant=inset]:has-data-[layout=fixed]:h-[calc(100svh-(var(--spacing)*4))]'
          )}
        >
          <Header fixed>
            <Breadcrumbs />
            <div className='ml-auto flex items-center gap-2'>
              <Search />
              <LanguageChange />
              <ThemeSwitch />
              <ThemePopover />
              <ConfigDrawer />
              <ProfileDropdown />
            </div>
          </Header>
          {children ?? <Outlet />}
        </SidebarInset>
      </SidebarProvider>
    </SearchProvider>
  )
}

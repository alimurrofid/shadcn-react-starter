import { useCallback } from 'react'
import { Outlet } from '@tanstack/react-router'
import { useThemeStore } from '@/stores/theme-store'
import { getCookie } from '@/lib/cookies'
import { cn } from '@/lib/utils'
import { SearchProvider } from '@/context/search-provider'
import { useSystemThemeObserver } from '@/hooks/use-system-theme'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { Header } from '@/components/layout/header'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { ConfigDrawer } from '@/components/config-drawer'
import { ErrorBoundary } from '@/components/error-boundary'
import { LanguageChange } from '@/components/language-change'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { SkipToMain } from '@/components/skip-to-main'
import { ThemeSwitch } from '@/components/theme-switch'
import { RouteError } from '@/features/errors/route-error'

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
            '@container/content max-w-full min-w-0',
            'has-data-[layout=fixed]:h-svh',
            'peer-data-[variant=inset]:has-data-[layout=fixed]:h-[calc(100svh-(var(--spacing)*4))]'
          )}
        >
          <Header fixed>
            <Search />
            <div className='ml-auto flex shrink-0 items-center gap-2'>
              <LanguageChange />
              <ThemeSwitch />
              <ConfigDrawer />
              <ProfileDropdown />
            </div>
          </Header>
          <ErrorBoundary
            fallback={(error, reset) => (
              <RouteError
                error={error}
                reset={reset}
                source='authenticated-layout'
              />
            )}
          >
            {children ?? <Outlet />}
          </ErrorBoundary>
        </SidebarInset>
      </SidebarProvider>
    </SearchProvider>
  )
}

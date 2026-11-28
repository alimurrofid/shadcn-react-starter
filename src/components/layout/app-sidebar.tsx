import { useState } from 'react'
import { useSidebarConfigStore } from '@/stores/sidebar-config-store'
import { useSidebarNavigation } from '@/hooks/use-sidebar-navigation'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { AppTitle } from './app-title'
import { NavGroup } from './nav-group'
import { NavUser } from './nav-user'

export function AppSidebar() {
  const variant = useSidebarConfigStore((state) => state.variant)
  const collapsible = useSidebarConfigStore((state) => state.collapsible)
  const { open, setOpen, isMobile } = useSidebar()
  const [expandedByHover, setExpandedByHover] = useState(false)

  const {
    menuMode,
    visibleItems,
    activeParentNode,
    isRouteActive,
    enterSubmenu,
    exitSubmenu,
  } = useSidebarNavigation()

  const handleMouseEnter = () => {
    if (menuMode === 'hover' && !isMobile && !open) {
      setExpandedByHover(true)
      setOpen(true)
    }
  }

  const handleMouseLeave = () => {
    if (expandedByHover) {
      setExpandedByHover(false)
      setOpen(false)
    }
  }

  return (
    <Sidebar
      collapsible={collapsible}
      variant={variant}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <SidebarHeader>
        <AppTitle />
      </SidebarHeader>
      <SidebarContent>
        <NavGroup
          items={visibleItems}
          menuMode={menuMode}
          activeParentNode={activeParentNode}
          isRouteActive={isRouteActive}
          onEnterSubmenu={enterSubmenu}
          onExitSubmenu={exitSubmenu}
        />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

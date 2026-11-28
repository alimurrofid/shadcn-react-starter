import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRouterState } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import { useSidebarConfigStore } from '@/stores/sidebar-config-store'
import {
  type SidebarNavNode,
  buildSidebarNavTree,
  findMenuTrail,
} from '@/lib/menu-tree'

function findNodeById(
  nodes: SidebarNavNode[],
  id: number | null
): SidebarNavNode | null {
  if (id === null) return null
  for (const node of nodes) {
    if (node.id === id) return node
    const nested = findNodeById(node.children, id)
    if (nested) return nested
  }
  return null
}

/**
 * Computes active sidebar items, breadcrumb trail, and Vercel-style nested drill-down stack.
 */
export function useSidebarNavigation() {
  const { t } = useTranslation('common')
  const menus = useAuthStore((state) => state.menus)
  const menuMode = useSidebarConfigStore((state) => state.menuMode)
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  const navTree = useMemo(() => buildSidebarNavTree(menus, t), [menus, t])
  const menuTrail = useMemo(
    () => findMenuTrail(menus, pathname, t),
    [menus, pathname, t]
  )

  const inferredParentId = useMemo(() => {
    if (menuTrail.length >= 2) {
      return menuTrail[menuTrail.length - 2]?.id ?? null
    }
    return null
  }, [menuTrail])

  const [manualParentId, setManualParentId] = useState<number | null>(null)
  const [hasManualSelection, setHasManualSelection] = useState(false)

  const activeParentId =
    menuMode === 'vercel'
      ? hasManualSelection
        ? manualParentId
        : inferredParentId
      : null

  const activeParentNode = useMemo(
    () => findNodeById(navTree, activeParentId),
    [navTree, activeParentId]
  )

  const visibleItems = useMemo(() => {
    if (menuMode === 'vercel' && activeParentNode) {
      return activeParentNode.children
    }
    return navTree
  }, [activeParentNode, menuMode, navTree])

  const enterSubmenu = useCallback((node: SidebarNavNode) => {
    if (node.children.length === 0) return
    setHasManualSelection(true)
    setManualParentId(node.id)
  }, [])

  const exitSubmenu = useCallback(() => {
    setHasManualSelection(true)
    setManualParentId(null)
  }, [])

  const isRouteActive = useCallback(
    (url?: string | null) => {
      if (!url) return false
      if (pathname === url) return true
      return url !== '/' && pathname.startsWith(`${url}/`)
    },
    [pathname]
  )

  return {
    pathname,
    menuMode,
    navTree,
    menuTrail,
    activeParentNode,
    visibleItems,
    enterSubmenu,
    exitSubmenu,
    isRouteActive,
  }
}

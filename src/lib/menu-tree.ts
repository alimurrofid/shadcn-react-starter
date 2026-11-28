import type { TFunction } from 'i18next'
import type { LucideIcon } from 'lucide-react'
import type { MenuNode } from '@/types/api'
import { getNavigationIcon } from '@/lib/navigation-icons'

export interface SidebarNavNode {
  id: number
  code: string
  title: string
  url: string | null
  icon: LucideIcon
  children: SidebarNavNode[]
}

interface FlattenedNavItem {
  id: number
  code: string
  title: string
  url: string
  icon: LucideIcon
  parents: string[]
}

const MENU_CODE_I18N_MAP = {
  dashboard: 'nav.dashboard',
  products: 'nav.products',
  settings: 'nav.settings',
  'settings.users': 'nav.users',
  'settings.roles': 'nav.roles',
  'settings.permissions': 'nav.permissions',
  'settings.role-permissions': 'nav.rolePermissions',
  'settings.user-access': 'nav.userAccess',
  'settings.menus': 'nav.menus',
} as const

type MenuI18nKey = (typeof MENU_CODE_I18N_MAP)[keyof typeof MENU_CODE_I18N_MAP]

function resolveMenuTitle(
  node: Pick<MenuNode, 'code' | 'name'>,
  t?: TFunction<'common'>
): string {
  if (!t) return node.name
  const key = MENU_CODE_I18N_MAP[
    node.code as keyof typeof MENU_CODE_I18N_MAP
  ] as MenuI18nKey | undefined
  return key ? t(key) : node.name
}

export function buildSidebarNavTree(
  menus: MenuNode[],
  t?: TFunction<'common'>
): SidebarNavNode[] {
  const result: SidebarNavNode[] = []

  const sorted = [...menus].sort((a, b) => a.sort_order - b.sort_order)
  for (const node of sorted) {
    if (!node.is_active) continue
    const children = buildSidebarNavTree(node.children, t)
    if (!node.url && children.length === 0) continue

    result.push({
      id: node.m_menus_id,
      code: node.code,
      title: resolveMenuTitle(node, t),
      url: node.url,
      icon: getNavigationIcon(node.icon),
      children,
    })
  }

  return result
}

export function flattenNavTree(
  menus: MenuNode[],
  t?: TFunction<'common'>,
  parents: string[] = []
): FlattenedNavItem[] {
  const items: FlattenedNavItem[] = []
  const sorted = [...menus].sort((a, b) => a.sort_order - b.sort_order)

  for (const node of sorted) {
    if (!node.is_active) continue
    const title = resolveMenuTitle(node, t)
    const icon = getNavigationIcon(node.icon)

    if (node.url) {
      items.push({
        id: node.m_menus_id,
        code: node.code,
        title,
        url: node.url,
        icon,
        parents,
      })
    }

    if (node.children.length > 0) {
      items.push(...flattenNavTree(node.children, t, [...parents, title]))
    }
  }

  return items
}

function normalizePath(path: string): string {
  const stripped = path.split('?')[0]?.split('#')[0] ?? path
  return stripped.length > 1 ? stripped.replace(/\/+$/, '') : stripped
}

function isUrlPrefixMatch(pathname: string, url: string): boolean {
  const target = normalizePath(url)
  if (pathname === target) return true
  if (target === '/') return false
  return pathname.startsWith(`${target}/`)
}

/**
 * Finds the best matching breadcrumb trail for the current pathname inside the menu tree.
 */
export function findMenuTrail(
  menus: MenuNode[],
  pathname: string,
  t?: TFunction<'common'>
): SidebarNavNode[] {
  const normalizedPath = normalizePath(pathname)
  const tree = buildSidebarNavTree(menus, t)

  const match: {
    exact: SidebarNavNode[] | null
    prefix: { length: number; trail: SidebarNavNode[] } | null
  } = {
    exact: null,
    prefix: null,
  }

  function dfs(nodes: SidebarNavNode[], trail: SidebarNavNode[]): void {
    for (const node of nodes) {
      const nextTrail = [...trail, node]
      if (node.url) {
        const cleanUrl = normalizePath(node.url)
        if (cleanUrl === normalizedPath) {
          match.exact = nextTrail
          return
        }
        if (isUrlPrefixMatch(normalizedPath, cleanUrl)) {
          if (!match.prefix || cleanUrl.length > match.prefix.length) {
            match.prefix = { length: cleanUrl.length, trail: nextTrail }
          }
        }
      }
      if (node.children.length > 0) {
        dfs(node.children, nextTrail)
      }
    }
  }

  dfs(tree, [])
  return match.exact ?? match.prefix?.trail ?? []
}

interface MenuParentOption {
  id: number
  code: string
  label: string
  depth: number
}

export function flattenMenuOptions(
  menus: readonly MenuNode[],
  depth = 0
): MenuParentOption[] {
  const sorted = [...menus].sort((a, b) => a.sort_order - b.sort_order)
  return sorted.flatMap((node) => [
    {
      id: node.m_menus_id,
      code: node.code,
      label: node.name,
      depth,
    },
    ...flattenMenuOptions(node.children ?? [], depth + 1),
  ])
}

export function findMenuDescendantIds(
  menus: readonly MenuNode[],
  targetId: number
): number[] {
  const collectDescendants = (node: MenuNode): number[] =>
    (node.children ?? []).flatMap((child) => [
      child.m_menus_id,
      ...collectDescendants(child),
    ])

  const search = (nodes: readonly MenuNode[]): number[] | null => {
    for (const node of nodes) {
      if (node.m_menus_id === targetId) {
        return collectDescendants(node)
      }
      const nested = search(node.children ?? [])
      if (nested !== null) return nested
    }
    return null
  }

  return search(menus) ?? []
}

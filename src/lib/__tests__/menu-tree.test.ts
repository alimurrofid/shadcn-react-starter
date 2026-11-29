import { describe, expect, it } from 'vitest'
import type { MenuNode } from '@/types/api'
import {
  buildSidebarNavTree,
  findMenuDescendantIds,
  findMenuTrail,
  flattenMenuOptions,
  flattenNavTree,
} from '../menu-tree'

const sampleMenus: MenuNode[] = [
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
    m_menus_id: 2,
    code: 'inactive-group',
    name: 'Hidden Group',
    url: null,
    icon: null,
    parent_id: null,
    sort_order: 2,
    permission_id: 2,
    permission_code: 'products.view',
    is_active: false,
    children: [
      {
        m_menus_id: 99,
        code: 'hidden-item',
        name: 'Hidden Item',
        url: '/hidden',
        icon: null,
        parent_id: 2,
        sort_order: 1,
        permission_id: 2,
        permission_code: 'products.view',
        is_active: true,
        children: [],
      },
    ],
  },
  {
    m_menus_id: 4,
    code: 'settings',
    name: 'Settings',
    url: null,
    icon: 'Settings',
    parent_id: null,
    sort_order: 3,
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

describe('menu-tree helpers', () => {
  it('filters inactive menus and flattens navigable routes', () => {
    const tree = buildSidebarNavTree(sampleMenus)
    expect(tree.map((item) => item.code)).toEqual(['dashboard', 'settings'])

    const flat = flattenNavTree(sampleMenus)
    expect(flat.map((item) => item.url)).toEqual([
      '/dashboard',
      '/settings/users',
    ])
    expect(flat[1]?.parents).toEqual(['Settings'])
  })

  it('finds exact and nested prefix menu trails for breadcrumbs', () => {
    const exact = findMenuTrail(sampleMenus, '/dashboard')
    expect(exact.map((item) => item.code)).toEqual(['dashboard'])

    const nested = findMenuTrail(sampleMenus, '/settings/users/42/edit')
    expect(nested.map((item) => item.code)).toEqual([
      'settings',
      'settings.users',
    ])
  })

  it('flattens menu options and collects descendant IDs for parent exclusion', () => {
    const options = flattenMenuOptions(sampleMenus)
    expect(options.map((item) => [item.id, item.depth])).toEqual([
      [1, 0],
      [2, 0],
      [99, 1],
      [4, 0],
      [5, 1],
    ])
    expect(findMenuDescendantIds(sampleMenus, 4)).toEqual([5])
    expect(findMenuDescendantIds(sampleMenus, 999)).toEqual([])
  })
})

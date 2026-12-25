import type { DataTableQuery } from '@/types/api'

export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  dashboard: {
    summary: ['dashboard', 'summary'] as const,
  },
  products: {
    all: ['products'] as const,
    list: (params: Partial<DataTableQuery> = {}) =>
      ['products', 'list', params] as const,
    detail: (id: number) => ['products', 'detail', id] as const,
  },
  users: {
    all: ['users'] as const,
    list: (params: Partial<DataTableQuery> = {}) =>
      ['users', 'list', params] as const,
    detail: (id: number) => ['users', 'detail', id] as const,
  },
  roles: {
    all: ['roles'] as const,
    options: ['roles', 'options'] as const,
    list: (params: Partial<DataTableQuery> = {}) =>
      ['roles', 'list', params] as const,
    detail: (id: number) => ['roles', 'detail', id] as const,
  },
  permissions: {
    all: ['permissions'] as const,
    options: ['permissions', 'options'] as const,
    list: (params: Partial<DataTableQuery> = {}) =>
      ['permissions', 'list', params] as const,
  },
  rolePermissions: {
    all: ['role-permissions'] as const,
    list: (params: Partial<DataTableQuery> = {}) =>
      ['role-permissions', 'list', params] as const,
  },
  userAccess: {
    all: ['user-access'] as const,
    list: (params: Partial<DataTableQuery> = {}) =>
      ['user-access', 'list', params] as const,
  },
  menus: {
    all: ['menus'] as const,
    tree: ['menus', 'tree'] as const,
  },
} as const

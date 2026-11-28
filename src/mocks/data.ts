import type {
  AuthContext,
  MenuNode,
  Permission,
  PermissionBrief,
  Product,
  Role,
  RoleBrief,
  RolePermissionSummary,
  User,
  UserAccess,
  UserDetail,
} from '@/types/api'

const NOW = '2026-01-01T00:00:00.000Z'

export const authState = {
  currentUserId: 1,
}

export const permissions: Permission[] = [
  {
    m_permissions_id: 1,
    code: 'dashboard.view',
    name: 'View Dashboard',
    group_name: 'dashboard',
    description: 'Access dashboard summary and statistics',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 2,
    code: 'products.view',
    name: 'View Products',
    group_name: 'products',
    description: 'View product list and details',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 3,
    code: 'products.create',
    name: 'Create Products',
    group_name: 'products',
    description: 'Create new products',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 4,
    code: 'products.update',
    name: 'Update Products',
    group_name: 'products',
    description: 'Edit existing products',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 5,
    code: 'products.delete',
    name: 'Delete Products',
    group_name: 'products',
    description: 'Delete products',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 6,
    code: 'settings.users.view',
    name: 'View Users',
    group_name: 'users',
    description: 'View users list and details',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 7,
    code: 'settings.users.create',
    name: 'Create Users',
    group_name: 'users',
    description: 'Create new user accounts',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 8,
    code: 'settings.users.update',
    name: 'Update Users',
    group_name: 'users',
    description: 'Edit user accounts',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 9,
    code: 'settings.users.delete',
    name: 'Delete Users',
    group_name: 'users',
    description: 'Delete user accounts',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 10,
    code: 'settings.roles.view',
    name: 'View Roles',
    group_name: 'roles',
    description: 'View roles list',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 11,
    code: 'settings.roles.create',
    name: 'Create Roles',
    group_name: 'roles',
    description: 'Create new roles',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 12,
    code: 'settings.roles.update',
    name: 'Update Roles',
    group_name: 'roles',
    description: 'Edit roles',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 13,
    code: 'settings.roles.delete',
    name: 'Delete Roles',
    group_name: 'roles',
    description: 'Delete roles',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 14,
    code: 'settings.permissions.view',
    name: 'View Permissions',
    group_name: 'permissions',
    description: 'View permissions list',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 15,
    code: 'settings.permissions.create',
    name: 'Create Permissions',
    group_name: 'permissions',
    description: 'Create new permissions',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 16,
    code: 'settings.permissions.update',
    name: 'Update Permissions',
    group_name: 'permissions',
    description: 'Edit permissions',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 17,
    code: 'settings.permissions.delete',
    name: 'Delete Permissions',
    group_name: 'permissions',
    description: 'Delete permissions',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 18,
    code: 'settings.role-permissions.view',
    name: 'View Role Permissions',
    group_name: 'role-permissions',
    description: 'View role to permission assignments',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 19,
    code: 'settings.role-permissions.update',
    name: 'Update Role Permissions',
    group_name: 'role-permissions',
    description: 'Update role to permission assignments',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 20,
    code: 'settings.user-access.view',
    name: 'View User Access',
    group_name: 'user-access',
    description: 'View user role and permission matrix',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 21,
    code: 'settings.user-access.update',
    name: 'Update User Access',
    group_name: 'user-access',
    description: 'Assign user roles and direct permissions',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 22,
    code: 'settings.menus.view',
    name: 'View Menus',
    group_name: 'menus',
    description: 'View navigation menu structure',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 23,
    code: 'settings.menus.create',
    name: 'Create Menus',
    group_name: 'menus',
    description: 'Create navigation menu items',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 24,
    code: 'settings.menus.update',
    name: 'Update Menus',
    group_name: 'menus',
    description: 'Update and reorder navigation menus',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_permissions_id: 25,
    code: 'settings.menus.delete',
    name: 'Delete Menus',
    group_name: 'menus',
    description: 'Delete navigation menu items',
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
]

export const roles: Role[] = [
  {
    m_roles_id: 1,
    code: 'super-admin',
    name: 'Super Admin',
    description: 'Unrestricted system administrator',
    is_active: true,
    is_super_admin: true,
    permissions_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_roles_id: 2,
    code: 'admin',
    name: 'Admin',
    description: 'Operational administrator',
    is_active: true,
    is_super_admin: false,
    permissions_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_roles_id: 3,
    code: 'user',
    name: 'User',
    description: 'Standard viewer access',
    is_active: true,
    is_super_admin: false,
    permissions_count: 0,
    users_count: 0,
    created_at: NOW,
    updated_at: null,
  },
]

export const users: User[] = [
  {
    m_users_id: 1,
    name: 'Super Admin',
    username: 'superadmin',
    email: 'superadmin@example.com',
    phone: '081234567890',
    address: 'Jakarta, Indonesia',
    is_active: true,
    last_login_at: NOW,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_users_id: 2,
    name: 'Admin Operasional',
    username: 'admin',
    email: 'admin@example.com',
    phone: '081298765432',
    address: 'Bandung, Indonesia',
    is_active: true,
    last_login_at: NOW,
    created_at: NOW,
    updated_at: null,
  },
  {
    m_users_id: 3,
    name: 'Pengguna Demo',
    username: 'user',
    email: 'user@example.com',
    phone: null,
    address: 'Surabaya, Indonesia',
    is_active: true,
    last_login_at: null,
    created_at: NOW,
    updated_at: null,
  },
]

export const rolePermissions: Record<number, number[]> = {
  1: permissions.map((item) => item.m_permissions_id),
  2: [1, 2, 3, 4, 5, 6, 10, 14, 18, 20, 22],
  3: [1, 2],
}

export const userRoles: Record<number, number[]> = {
  1: [1],
  2: [2],
  3: [3],
}

export const userDirectPermissions: Record<number, number[]> = {
  1: [],
  2: [],
  3: [],
}

const PRODUCT_CATALOG = [
  {
    name: 'Indomie Goreng Original',
    brand: 'Indofood',
    category: 'Makanan Instan',
    unit: 'pcs',
    price: 3500,
    stock: 250,
  },
  {
    name: 'Aqua Botol 600ml',
    brand: 'Danone',
    category: 'Minuman',
    unit: 'botol',
    price: 4000,
    stock: 300,
  },
  {
    name: 'Kopi Kapal Api Special',
    brand: 'Kapal Api',
    category: 'Minuman',
    unit: 'sachet',
    price: 2500,
    stock: 180,
  },
  {
    name: 'Kecap Manis Bango 520ml',
    brand: 'Unilever',
    category: 'Bumbu Dapur',
    unit: 'pouch',
    price: 24500,
    stock: 75,
  },
  {
    name: 'Minyak Goreng Bimoli 2L',
    brand: 'Salim Ivomas',
    category: 'Sembako',
    unit: 'pouch',
    price: 36000,
    stock: 90,
  },
  {
    name: 'Beras Pandan Wangi 5kg',
    brand: 'Cap Topi Koki',
    category: 'Sembako',
    unit: 'sak',
    price: 74000,
    stock: 40,
  },
]

export const products: Product[] = Array.from({ length: 30 }, (_, index) => {
  const num = index + 1
  const template = PRODUCT_CATALOG[index % PRODUCT_CATALOG.length]!
  const batchSuffix =
    index >= PRODUCT_CATALOG.length
      ? ` Batch ${Math.floor(index / PRODUCT_CATALOG.length) + 1}`
      : ''

  return {
    m_products_id: num,
    code: `SKU-${String(num).padStart(3, '0')}`,
    name: `${template.name}${batchSuffix}`,
    brand: template.brand,
    category: template.category,
    unit: template.unit,
    description: `Produk mock ${template.name} untuk katalog starter`,
    price: template.price + index * 500,
    stock: template.stock + (index % 7) * 10,
    is_active: num % 6 !== 0,
    created_at: new Date(Date.UTC(2026, 0, num)).toISOString(),
    updated_at: null,
  }
})

export const menus: MenuNode[] = [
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
    m_menus_id: 3,
    code: 'products',
    name: 'Produk',
    url: '/products',
    icon: 'Package',
    parent_id: null,
    sort_order: 2,
    permission_id: 2,
    permission_code: 'products.view',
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
    sort_order: 3,
    permission_id: null,
    permission_code: null,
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
      {
        m_menus_id: 6,
        code: 'settings.roles',
        name: 'Role',
        url: '/settings/roles',
        icon: 'Shield',
        parent_id: 4,
        sort_order: 2,
        permission_id: 10,
        permission_code: 'settings.roles.view',
        is_active: true,
        children: [],
      },
      {
        m_menus_id: 7,
        code: 'settings.permissions',
        name: 'Permission',
        url: '/settings/permissions',
        icon: 'KeyRound',
        parent_id: 4,
        sort_order: 3,
        permission_id: 14,
        permission_code: 'settings.permissions.view',
        is_active: true,
        children: [],
      },
      {
        m_menus_id: 8,
        code: 'settings.role-permissions',
        name: 'Hak Akses Role',
        url: '/settings/role-permissions',
        icon: 'UserCheck',
        parent_id: 4,
        sort_order: 4,
        permission_id: 18,
        permission_code: 'settings.role-permissions.view',
        is_active: true,
        children: [],
      },
      {
        m_menus_id: 9,
        code: 'settings.user-access',
        name: 'Akses Pengguna',
        url: '/settings/user-access',
        icon: 'SlidersHorizontal',
        parent_id: 4,
        sort_order: 5,
        permission_id: 20,
        permission_code: 'settings.user-access.view',
        is_active: true,
        children: [],
      },
      {
        m_menus_id: 10,
        code: 'settings.menus',
        name: 'Manajemen Menu',
        url: '/settings/menus',
        icon: 'ListTree',
        parent_id: 4,
        sort_order: 6,
        permission_id: 22,
        permission_code: 'settings.menus.view',
        is_active: true,
        children: [],
      },
    ],
  },
]

export function nextId<T>(items: T[], getId: (item: T) => number): number {
  return items.reduce((max, item) => Math.max(max, getId(item)), 0) + 1
}

export function setCurrentUser(userId: number): void {
  authState.currentUserId = userId
}

export function roleHasSuperAdmin(roleId: number): boolean {
  return Boolean(
    roles.find((role) => role.m_roles_id === roleId)?.is_super_admin
  )
}

export function refreshCounts(): void {
  for (const role of roles) {
    role.permissions_count = (rolePermissions[role.m_roles_id] ?? []).length
    role.users_count = Object.values(userRoles).filter((assigned) =>
      assigned.includes(role.m_roles_id)
    ).length
  }

  for (const permission of permissions) {
    permission.roles_count = Object.values(rolePermissions).filter((assigned) =>
      assigned.includes(permission.m_permissions_id)
    ).length
    permission.users_count = Object.values(userDirectPermissions).filter(
      (assigned) => assigned.includes(permission.m_permissions_id)
    ).length
  }
}

function getEffectivePermissions(userId: number): string[] {
  const assignedRoleIds = userRoles[userId] ?? []
  if (assignedRoleIds.some((roleId) => roleHasSuperAdmin(roleId))) {
    return permissions
      .filter((permission) => permission.is_active)
      .map((permission) => permission.code)
  }

  const permissionIds = new Set<number>(userDirectPermissions[userId] ?? [])
  for (const roleId of assignedRoleIds) {
    for (const permissionId of rolePermissions[roleId] ?? []) {
      permissionIds.add(permissionId)
    }
  }

  return permissions
    .filter(
      (permission) =>
        permission.is_active && permissionIds.has(permission.m_permissions_id)
    )
    .map((permission) => permission.code)
}

function filterAccessibleMenus(
  nodes: MenuNode[],
  allowed: Set<string>
): MenuNode[] {
  const result: MenuNode[] = []
  for (const node of nodes) {
    if (!node.is_active) continue
    const children = filterAccessibleMenus(node.children, allowed)
    const hasPermission =
      !node.permission_code || allowed.has(node.permission_code)
    if (node.url ? hasPermission : children.length > 0 || hasPermission) {
      result.push({
        ...node,
        children,
      })
    }
  }
  return result
}

export function authContext(): AuthContext {
  const user =
    users.find((item) => item.m_users_id === authState.currentUserId) ??
    users[0]!
  const effective = getEffectivePermissions(user.m_users_id)
  return {
    user,
    permissions: effective,
    menus: filterAccessibleMenus(menus, new Set(effective)),
  }
}

function toRoleBriefs(roleIds: number[]): RoleBrief[] {
  return roleIds
    .map((id) => roles.find((role) => role.m_roles_id === id))
    .filter((role): role is Role => Boolean(role))
    .map((role) => ({
      m_roles_id: role.m_roles_id,
      code: role.code,
      name: role.name,
    }))
}

function toPermissionBriefs(permissionIds: number[]): PermissionBrief[] {
  return permissionIds
    .map((id) =>
      permissions.find((permission) => permission.m_permissions_id === id)
    )
    .filter((permission): permission is Permission => Boolean(permission))
    .map((permission) => ({
      m_permissions_id: permission.m_permissions_id,
      code: permission.code,
      name: permission.name,
    }))
}

export function userDetail(user: User): UserDetail {
  return {
    ...user,
    roles: toRoleBriefs(userRoles[user.m_users_id] ?? []),
    direct_permissions: toPermissionBriefs(
      userDirectPermissions[user.m_users_id] ?? []
    ),
    effective_permissions: getEffectivePermissions(user.m_users_id),
  }
}

export function rolePermissionSummary(role: Role): RolePermissionSummary {
  const ids = rolePermissions[role.m_roles_id] ?? []
  return {
    m_roles_id: role.m_roles_id,
    code: role.code,
    name: role.name,
    is_active: role.is_active,
    is_super_admin: role.is_super_admin,
    permission_ids: [...ids],
    permissions_count: ids.length,
    users_count: role.users_count,
  }
}

export function userAccessRow(user: User): UserAccess {
  return {
    m_users_id: user.m_users_id,
    name: user.name,
    username: user.username,
    email: user.email,
    is_active: user.is_active,
    roles: toRoleBriefs(userRoles[user.m_users_id] ?? []),
    direct_permission_ids: [...(userDirectPermissions[user.m_users_id] ?? [])],
    effective_permissions: getEffectivePermissions(user.m_users_id),
  }
}

refreshCounts()

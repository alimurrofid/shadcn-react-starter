import { HttpResponse, http } from 'msw'
import type {
  ApiErrorCode,
  FilterOperator,
  MenuNode,
  PaginationMeta,
  Permission,
  Product,
  Role,
  TableFilter,
  User,
} from '@/types/api'
import { env } from '@/utils/env'
import {
  authContext,
  authState,
  menus,
  nextId,
  permissions,
  products,
  refreshCounts,
  roleHasSuperAdmin,
  rolePermissionSummary,
  rolePermissions,
  roles,
  setCurrentUser,
  userAccessRow,
  userDetail,
  userDirectPermissions,
  userRoles,
  users,
} from './data'

const apiPrefix = (env.VITE_SERVER_API_PREFIX || '/api/v1').replace(/\/+$/, '')
const API = `*${apiPrefix}`

function envelope<T>(data: T) {
  return HttpResponse.json({
    success: true,
    message: 'OK',
    data,
  })
}

function listEnvelope<T>(data: T[], meta: PaginationMeta) {
  return HttpResponse.json({
    success: true,
    message: 'OK',
    data,
    meta,
  })
}

function errorResponse(status: number, code: ApiErrorCode, message: string) {
  return HttpResponse.json(
    {
      success: false,
      message,
      code,
      request_id: 'mock-request-id',
      timestamp: new Date().toISOString(),
    },
    { status }
  )
}

function isBlankValue(value: unknown): boolean {
  return value === null || value === undefined || String(value).trim() === ''
}

function extractFilterSpec(raw: unknown): {
  operator: FilterOperator
  value: unknown
} {
  if (typeof raw === 'object' && raw !== null && 'operator' in raw) {
    const record = raw as { operator?: string; value?: unknown }
    const operator = (
      record.operator === 'notEqual'
        ? 'notEquals'
        : (record.operator ?? 'contains')
    ) as FilterOperator
    return { operator, value: record.value }
  }
  if (Array.isArray(raw)) {
    return { operator: 'in', value: raw }
  }
  if (typeof raw === 'boolean' || typeof raw === 'number') {
    return { operator: 'equals', value: raw }
  }
  return { operator: 'contains', value: raw }
}

function matchesFilter(rawValue: unknown, filter: TableFilter): boolean {
  const { value, operator } = extractFilterSpec(filter.value)
  if (operator === 'blank') return isBlankValue(rawValue)
  if (operator === 'notBlank') return !isBlankValue(rawValue)

  const text =
    rawValue === null || rawValue === undefined ? '' : String(rawValue)
  const lowerText = text.toLowerCase()

  if (operator === 'in' || operator === 'notIn') {
    const candidates = Array.isArray(value)
      ? value.map((item) => String(item).toLowerCase())
      : String(value)
          .split(',')
          .map((item) => item.trim().toLowerCase())
          .filter(Boolean)
    const matched = candidates.includes(lowerText)
    return operator === 'in' ? matched : !matched
  }

  if (operator === 'between') {
    const pair = Array.isArray(value) ? value : String(value).split(',')
    if (pair.length < 2) return true
    const min = Number(pair[0])
    const max = Number(pair[1])
    const numeric = Number(rawValue)
    if (!Number.isNaN(min) && !Number.isNaN(max) && !Number.isNaN(numeric)) {
      return numeric >= min && numeric <= max
    }
    return text >= String(pair[0]) && text <= String(pair[1])
  }

  const target = Array.isArray(value) ? String(value[0] ?? '') : String(value)
  const lowerTarget = target.toLowerCase()

  switch (operator) {
    case 'contains':
      return lowerText.includes(lowerTarget)
    case 'startsWith':
      return lowerText.startsWith(lowerTarget)
    case 'endsWith':
      return lowerText.endsWith(lowerTarget)
    case 'equals':
      return lowerText === lowerTarget
    case 'notEquals':
      return lowerText !== lowerTarget
    case 'gt':
      return Number(rawValue) > Number(target)
    case 'gte':
      return Number(rawValue) >= Number(target)
    case 'lt':
      return Number(rawValue) < Number(target)
    case 'lte':
      return Number(rawValue) <= Number(target)
    default:
      return true
  }
}

function compareValues(left: unknown, right: unknown): number {
  if (left === right) return 0
  if (left === null || left === undefined) return -1
  if (right === null || right === undefined) return 1
  if (typeof left === 'number' && typeof right === 'number') {
    return left - right
  }
  if (typeof left === 'boolean' && typeof right === 'boolean') {
    return Number(left) - Number(right)
  }
  return String(left).localeCompare(String(right))
}

function paginate<T extends object>(
  items: T[],
  request: Request,
  searchFields: string[]
): { data: T[]; meta: PaginationMeta } {
  const url = new URL(request.url)
  const page = Math.max(1, Number(url.searchParams.get('page') ?? 1) || 1)
  const perPage = Math.max(
    1,
    Number(url.searchParams.get('per_page') ?? 10) || 10
  )
  const search = (url.searchParams.get('search') ?? '').trim().toLowerCase()
  const sort = url.searchParams.get('sort')
  const dir = url.searchParams.get('dir') === 'desc' ? -1 : 1
  const rawFilters = url.searchParams.get('filters')

  let parsedFilters: TableFilter[] = []
  if (rawFilters) {
    try {
      const candidate = JSON.parse(rawFilters) as unknown
      if (Array.isArray(candidate)) {
        parsedFilters = candidate as TableFilter[]
      }
    } catch {
      parsedFilters = []
    }
  }

  let filtered = [...items]

  if (search) {
    filtered = filtered.filter((item) => {
      const record = item as Record<string, unknown>
      return searchFields.some((field) => {
        const fieldValue = record[field]
        return (
          fieldValue !== null &&
          fieldValue !== undefined &&
          String(fieldValue).toLowerCase().includes(search)
        )
      })
    })
  }

  if (parsedFilters.length > 0) {
    filtered = filtered.filter((item) => {
      const record = item as Record<string, unknown>
      return parsedFilters.every((filter) =>
        matchesFilter(record[filter.id], filter)
      )
    })
  }

  if (sort) {
    filtered.sort((left, right) => {
      const leftRecord = left as Record<string, unknown>
      const rightRecord = right as Record<string, unknown>
      return compareValues(leftRecord[sort], rightRecord[sort]) * dir
    })
  }

  const total = filtered.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const safePage = Math.min(page, lastPage)
  const start = (safePage - 1) * perPage

  return {
    data: filtered.slice(start, start + perPage),
    meta: {
      current_page: safePage,
      last_page: lastPage,
      per_page: perPage,
      total,
    },
  }
}

function findMenu(nodes: MenuNode[], id: number): MenuNode | undefined {
  for (const node of nodes) {
    if (node.m_menus_id === id) return node
    const found = findMenu(node.children, id)
    if (found) return found
  }
  return undefined
}

function removeMenu(nodes: MenuNode[], id: number): number {
  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index]!
    if (node.m_menus_id === id) {
      const removed = 1 + node.children.length
      nodes.splice(index, 1)
      return removed
    }
    const removed = removeMenu(node.children, id)
    if (removed > 0) return removed
  }
  return 0
}

function maxMenuId(nodes: MenuNode[]): number {
  return nodes.reduce(
    (max, node) => Math.max(max, node.m_menus_id, maxMenuId(node.children)),
    0
  )
}

function detachMenu(nodes: MenuNode[], id: number): MenuNode | null {
  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index]!
    if (node.m_menus_id === id) {
      nodes.splice(index, 1)
      return node
    }
    const detached = detachMenu(node.children, id)
    if (detached) return detached
  }
  return null
}

function sortMenuTree(nodes: MenuNode[]): void {
  nodes.sort((left, right) => left.sort_order - right.sort_order)
  for (const node of nodes) {
    if (node.children.length > 0) sortMenuTree(node.children)
  }
}

function menuPermissionInfo(permissionIdValue: number | null): {
  permission_id: number | null
  permission_code: string | null
} {
  if (!permissionIdValue) return { permission_id: null, permission_code: null }
  const permission = permissions.find(
    (item) => item.m_permissions_id === permissionIdValue
  )
  return {
    permission_id: permissionIdValue,
    permission_code: permission?.code ?? null,
  }
}

function toMenuNode(
  input: Partial<MenuNode> & { m_menus_id: number }
): MenuNode {
  return {
    m_menus_id: input.m_menus_id,
    code: input.code ?? '',
    name: input.name ?? '',
    url: input.url ?? null,
    icon: input.icon ?? null,
    parent_id: input.parent_id ?? null,
    sort_order: input.sort_order ?? 0,
    ...menuPermissionInfo(input.permission_id ?? null),
    is_active: input.is_active ?? true,
    children: input.children ?? [],
  }
}

function appendMenu(node: MenuNode): void {
  if (node.parent_id === null) {
    menus.push(node)
    return
  }

  const parent = findMenu(menus, node.parent_id)
  if (parent) parent.children.push(node)
}

function deleteUserData(id: number): void {
  const index = users.findIndex((user) => user.m_users_id === id)
  if (index >= 0) users.splice(index, 1)
  delete userRoles[id]
  delete userDirectPermissions[id]
}

function deleteRoleData(id: number): void {
  const index = roles.findIndex((role) => role.m_roles_id === id)
  if (index >= 0) roles.splice(index, 1)
  delete rolePermissions[id]
  for (const userId of Object.keys(userRoles)) {
    userRoles[Number(userId)] = (userRoles[Number(userId)] ?? []).filter(
      (roleId) => roleId !== id
    )
  }
}

function deletePermissionData(id: number): void {
  const index = permissions.findIndex(
    (permission) => permission.m_permissions_id === id
  )
  if (index >= 0) permissions.splice(index, 1)
  for (const roleId of Object.keys(rolePermissions)) {
    rolePermissions[Number(roleId)] = (
      rolePermissions[Number(roleId)] ?? []
    ).filter((permissionIdValue) => permissionIdValue !== id)
  }
  for (const userId of Object.keys(userDirectPermissions)) {
    userDirectPermissions[Number(userId)] = (
      userDirectPermissions[Number(userId)] ?? []
    ).filter((permissionIdValue) => permissionIdValue !== id)
  }
}

export const handlers = [
  http.get(`${API}/auth/csrf`, () =>
    envelope({
      token: 'mock-csrf-token',
      expires_at: new Date(Date.now() + 86_400_000).toISOString(),
    })
  ),

  http.post(`${API}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as {
      username: string
      password: string
    }
    if (body.password !== 'password') {
      return errorResponse(
        401,
        'UNAUTHENTICATED',
        'Username atau password salah.'
      )
    }

    const user = users.find(
      (item) => item.username === body.username.toLowerCase()
    )
    if (!user) {
      return errorResponse(
        401,
        'UNAUTHENTICATED',
        'Username atau password salah.'
      )
    }

    setCurrentUser(user.m_users_id)
    user.last_login_at = new Date().toISOString()
    return envelope(authContext())
  }),

  http.post(`${API}/auth/refresh`, () => envelope(authContext())),
  http.post(
    `${API}/auth/logout`,
    () => new HttpResponse(null, { status: 204 })
  ),
  http.post(
    `${API}/auth/logout-all`,
    () => new HttpResponse(null, { status: 204 })
  ),
  http.get(`${API}/auth/me`, () => envelope(authContext())),

  http.patch(`${API}/auth/profile`, async ({ request }) => {
    const body = (await request.json()) as Partial<User>
    const user = users.find(
      (item) => item.m_users_id === authState.currentUserId
    )
    if (!user) {
      return errorResponse(401, 'UNAUTHENTICATED', 'Sesi tidak valid.')
    }

    Object.assign(user, body)
    return envelope(user)
  }),

  http.put(
    `${API}/auth/password`,
    () => new HttpResponse(null, { status: 204 })
  ),

  http.get(`${API}/dashboard/summary`, () =>
    envelope({
      products: {
        total: products.length,
        active: products.filter((product) => product.is_active).length,
      },
      users: {
        total: users.length,
        active: users.filter((user) => user.is_active).length,
      },
      roles: { total: roles.length },
      permissions: { total: permissions.length },
      menus: {
        total: menus.flatMap((menu) => [menu, ...menu.children]).length,
      },
    })
  ),

  http.get(`${API}/products`, ({ request }) => {
    const result = paginate(products, request, [
      'code',
      'name',
      'brand',
      'category',
    ])
    return listEnvelope(result.data, result.meta)
  }),

  http.post(`${API}/products`, async ({ request }) => {
    const body = (await request.json()) as Omit<
      Product,
      'm_products_id' | 'created_at' | 'updated_at'
    >
    const product: Product = {
      ...body,
      m_products_id: nextId(products, (item) => item.m_products_id),
      created_at: new Date().toISOString(),
      updated_at: null,
    }
    products.push(product)
    return HttpResponse.json(
      { success: true, message: 'Data berhasil dibuat.', data: product },
      { status: 201 }
    )
  }),

  http.get(`${API}/products/:id`, ({ params }) => {
    const product = products.find(
      (item) => item.m_products_id === Number(params.id)
    )
    return product
      ? envelope(product)
      : errorResponse(404, 'NOT_FOUND', 'Produk tidak ditemukan.')
  }),

  http.patch(`${API}/products/:id`, async ({ params, request }) => {
    const product = products.find(
      (item) => item.m_products_id === Number(params.id)
    )
    if (!product) {
      return errorResponse(404, 'NOT_FOUND', 'Produk tidak ditemukan.')
    }
    Object.assign(product, (await request.json()) as Partial<Product>, {
      updated_at: new Date().toISOString(),
    })
    return envelope(product)
  }),

  http.delete(`${API}/products/:id`, ({ params }) => {
    const index = products.findIndex(
      (item) => item.m_products_id === Number(params.id)
    )
    if (index < 0) {
      return errorResponse(404, 'NOT_FOUND', 'Produk tidak ditemukan.')
    }
    products.splice(index, 1)
    return new HttpResponse(null, { status: 204 })
  }),

  http.post(`${API}/products/bulk-delete`, async ({ request }) => {
    const body = (await request.json()) as { ids: number[] }
    const ids = new Set(body.ids)
    let deleted = 0
    for (let index = products.length - 1; index >= 0; index -= 1) {
      if (ids.has(products[index]!.m_products_id)) {
        products.splice(index, 1)
        deleted += 1
      }
    }
    return envelope({ deleted })
  }),

  http.get(`${API}/users`, ({ request }) => {
    const result = paginate(users, request, ['name', 'username', 'email'])
    return listEnvelope(result.data, result.meta)
  }),

  http.post(`${API}/users`, async ({ request }) => {
    const body = (await request.json()) as Partial<User> & {
      password: string
      roles?: number[]
    }
    const user: User = {
      m_users_id: nextId(users, (item) => item.m_users_id),
      name: body.name ?? '',
      username: (body.username ?? '').toLowerCase(),
      email: body.email ?? null,
      phone: body.phone ?? null,
      address: body.address ?? null,
      is_active: body.is_active ?? true,
      last_login_at: null,
      created_at: new Date().toISOString(),
      updated_at: null,
    }
    users.push(user)
    userRoles[user.m_users_id] = body.roles?.length ? body.roles : [3]
    userDirectPermissions[user.m_users_id] = []
    refreshCounts()
    return HttpResponse.json(
      { success: true, message: 'User dibuat.', data: userDetail(user) },
      { status: 201 }
    )
  }),

  http.get(`${API}/users/:id`, ({ params }) => {
    const user = users.find((item) => item.m_users_id === Number(params.id))
    return user
      ? envelope(userDetail(user))
      : errorResponse(404, 'NOT_FOUND', 'User tidak ditemukan.')
  }),

  http.patch(`${API}/users/:id`, async ({ params, request }) => {
    const user = users.find((item) => item.m_users_id === Number(params.id))
    if (!user) {
      return errorResponse(404, 'NOT_FOUND', 'User tidak ditemukan.')
    }
    const body = (await request.json()) as Partial<User> & { roles?: number[] }
    if (body.roles) {
      userRoles[user.m_users_id] = [...new Set(body.roles)]
    }
    const { roles: _roles, ...profileFields } = body
    Object.assign(user, profileFields, {
      updated_at: new Date().toISOString(),
    })
    refreshCounts()
    return envelope(userDetail(user))
  }),

  http.delete(`${API}/users/:id`, ({ params }) => {
    const id = Number(params.id)
    if (id === authState.currentUserId) {
      return errorResponse(
        409,
        'CONFLICT',
        'Tidak dapat menghapus diri sendiri.'
      )
    }
    deleteUserData(id)
    refreshCounts()
    return new HttpResponse(null, { status: 204 })
  }),

  http.post(`${API}/users/bulk-delete`, async ({ request }) => {
    const body = (await request.json()) as { ids: number[] }
    if (body.ids.includes(authState.currentUserId)) {
      return errorResponse(
        409,
        'CONFLICT',
        'Tidak dapat menghapus diri sendiri.'
      )
    }
    let deleted = 0
    for (const id of body.ids) {
      if (users.some((user) => user.m_users_id === id)) {
        deleteUserData(id)
        deleted += 1
      }
    }
    refreshCounts()
    return envelope({ deleted })
  }),

  http.get(`${API}/roles`, ({ request }) => {
    const result = paginate(roles, request, ['code', 'name'])
    return listEnvelope(result.data, result.meta)
  }),

  http.post(`${API}/roles`, async ({ request }) => {
    const body = (await request.json()) as Partial<Role>
    const role: Role = {
      m_roles_id: nextId(roles, (item) => item.m_roles_id),
      code: body.code ?? '',
      name: body.name ?? '',
      description: body.description ?? null,
      is_active: body.is_active ?? true,
      is_super_admin: false,
      permissions_count: 0,
      users_count: 0,
      created_at: new Date().toISOString(),
      updated_at: null,
    }
    roles.push(role)
    rolePermissions[role.m_roles_id] = []
    refreshCounts()
    return HttpResponse.json(
      { success: true, message: 'Role dibuat.', data: role },
      { status: 201 }
    )
  }),

  http.get(`${API}/roles/:id`, ({ params }) => {
    const role = roles.find((item) => item.m_roles_id === Number(params.id))
    if (!role) {
      return errorResponse(404, 'NOT_FOUND', 'Role tidak ditemukan.')
    }
    return envelope({
      ...role,
      permissions: (rolePermissions[role.m_roles_id] ?? [])
        .map((permissionIdValue) =>
          permissions.find(
            (permission) => permission.m_permissions_id === permissionIdValue
          )
        )
        .filter((permission): permission is Permission => Boolean(permission))
        .map((permission) => ({
          m_permissions_id: permission.m_permissions_id,
          code: permission.code,
          name: permission.name,
        })),
    })
  }),

  http.patch(`${API}/roles/:id`, async ({ params, request }) => {
    const role = roles.find((item) => item.m_roles_id === Number(params.id))
    if (!role) {
      return errorResponse(404, 'NOT_FOUND', 'Role tidak ditemukan.')
    }
    const body = (await request.json()) as Partial<Role>
    Object.assign(role, body, { updated_at: new Date().toISOString() })
    return envelope(role)
  }),

  http.delete(`${API}/roles/:id`, ({ params }) => {
    const role = roles.find((item) => item.m_roles_id === Number(params.id))
    if (!role) {
      return errorResponse(404, 'NOT_FOUND', 'Role tidak ditemukan.')
    }
    if (role.is_super_admin || role.users_count > 0) {
      return errorResponse(
        409,
        'CONFLICT',
        'Role masih dipakai atau tidak dapat dihapus.'
      )
    }
    deleteRoleData(role.m_roles_id)
    refreshCounts()
    return new HttpResponse(null, { status: 204 })
  }),

  http.post(`${API}/roles/bulk-delete`, async ({ request }) => {
    const body = (await request.json()) as { ids: number[] }
    if (
      body.ids.some(
        (id) =>
          roleHasSuperAdmin(id) ||
          (roles.find((role) => role.m_roles_id === id)?.users_count ?? 0) > 0
      )
    ) {
      return errorResponse(
        409,
        'CONFLICT',
        'Ada role yang tidak dapat dihapus.'
      )
    }
    let deleted = 0
    for (const id of body.ids) {
      if (roles.some((role) => role.m_roles_id === id)) {
        deleteRoleData(id)
        deleted += 1
      }
    }
    refreshCounts()
    return envelope({ deleted })
  }),

  http.get(`${API}/permissions`, ({ request }) => {
    const result = paginate(permissions, request, [
      'code',
      'name',
      'group_name',
    ])
    return listEnvelope(result.data, result.meta)
  }),

  http.post(`${API}/permissions`, async ({ request }) => {
    const body = (await request.json()) as Partial<Permission>
    const permission: Permission = {
      m_permissions_id: nextId(permissions, (item) => item.m_permissions_id),
      code: body.code ?? '',
      name: body.name ?? '',
      group_name: body.group_name ?? null,
      description: body.description ?? null,
      is_active: body.is_active ?? true,
      roles_count: 0,
      users_count: 0,
      created_at: new Date().toISOString(),
      updated_at: null,
    }
    permissions.push(permission)
    refreshCounts()
    return HttpResponse.json(
      { success: true, message: 'Permission dibuat.', data: permission },
      { status: 201 }
    )
  }),

  http.patch(`${API}/permissions/:id`, async ({ params, request }) => {
    const permission = permissions.find(
      (item) => item.m_permissions_id === Number(params.id)
    )
    if (!permission) {
      return errorResponse(404, 'NOT_FOUND', 'Permission tidak ditemukan.')
    }
    Object.assign(permission, (await request.json()) as Partial<Permission>, {
      updated_at: new Date().toISOString(),
    })
    return envelope(permission)
  }),

  http.delete(`${API}/permissions/:id`, ({ params }) => {
    const permission = permissions.find(
      (item) => item.m_permissions_id === Number(params.id)
    )
    if (!permission) {
      return errorResponse(404, 'NOT_FOUND', 'Permission tidak ditemukan.')
    }
    if (permission.roles_count > 0 || permission.users_count > 0) {
      return errorResponse(409, 'CONFLICT', 'Permission masih dipakai.')
    }
    deletePermissionData(permission.m_permissions_id)
    refreshCounts()
    return new HttpResponse(null, { status: 204 })
  }),

  http.post(`${API}/permissions/bulk-delete`, async ({ request }) => {
    const body = (await request.json()) as { ids: number[] }
    if (
      body.ids.some((id) => {
        const permission = permissions.find(
          (item) => item.m_permissions_id === id
        )
        return (
          permission &&
          (permission.roles_count > 0 || permission.users_count > 0)
        )
      })
    ) {
      return errorResponse(
        409,
        'CONFLICT',
        'Ada permission yang masih dipakai.'
      )
    }

    let deleted = 0
    for (const id of body.ids) {
      if (
        permissions.some((permission) => permission.m_permissions_id === id)
      ) {
        deletePermissionData(id)
        deleted += 1
      }
    }
    refreshCounts()
    return envelope({ deleted })
  }),

  http.get(`${API}/role-permissions`, () =>
    envelope(roles.map(rolePermissionSummary))
  ),

  http.put(`${API}/role-permissions/:roleId`, async ({ params, request }) => {
    const role = roles.find((item) => item.m_roles_id === Number(params.roleId))
    if (!role) {
      return errorResponse(404, 'NOT_FOUND', 'Role tidak ditemukan.')
    }
    if (role.is_super_admin) {
      return errorResponse(
        409,
        'CONFLICT',
        'Permission super-admin tidak dapat diubah.'
      )
    }
    const body = (await request.json()) as { permissions: number[] }
    rolePermissions[role.m_roles_id] = [...new Set(body.permissions)]
    refreshCounts()
    return envelope({
      ...role,
      permission_ids: rolePermissions[role.m_roles_id]!,
      permissions_count: rolePermissions[role.m_roles_id]!.length,
    })
  }),

  http.get(`${API}/user-access`, ({ request }) => {
    const rows = users.map((user) => {
      const access = userAccessRow(user)
      return {
        ...access,
        created_at: user.created_at,
        roles_text: access.roles.map((role) => role.name).join(', '),
        direct_permissions_count: access.direct_permission_ids.length,
      }
    })
    const url = new URL(request.url)
    const clonedUrl = new URL(url.toString())
    const sortParam = clonedUrl.searchParams.get('sort')
    if (sortParam === 'roles') clonedUrl.searchParams.set('sort', 'roles_text')
    else if (sortParam === 'direct_permissions') {
      clonedUrl.searchParams.set('sort', 'direct_permissions_count')
    }

    const result = paginate(rows, new Request(clonedUrl, request), [
      'name',
      'username',
      'email',
    ])
    return listEnvelope(
      result.data.map(
        ({
          created_at: _c,
          roles_text: _r,
          direct_permissions_count: _d,
          ...access
        }) => access
      ),
      result.meta
    )
  }),

  http.put(`${API}/user-access/:userId`, async ({ params, request }) => {
    const user = users.find((item) => item.m_users_id === Number(params.userId))
    if (!user) {
      return errorResponse(404, 'NOT_FOUND', 'User tidak ditemukan.')
    }
    const body = (await request.json()) as {
      roles: number[]
      direct_permissions: number[]
    }
    if (
      user.m_users_id === authState.currentUserId &&
      (userRoles[user.m_users_id] ?? []).includes(1) &&
      !body.roles.includes(1)
    ) {
      return errorResponse(
        409,
        'CONFLICT',
        'Tidak dapat menghapus role super-admin milik sendiri.'
      )
    }

    userRoles[user.m_users_id] = [...new Set(body.roles)]
    userDirectPermissions[user.m_users_id] = [
      ...new Set(body.direct_permissions),
    ]
    refreshCounts()
    return envelope(userAccessRow(user))
  }),

  http.get(`${API}/menus/tree`, ({ request }) => {
    const includeInactive =
      new URL(request.url).searchParams.get('include_inactive') !== 'false'
    const filter = (nodes: MenuNode[]): MenuNode[] =>
      nodes
        .filter((node) => includeInactive || node.is_active)
        .map((node) => ({ ...node, children: filter(node.children) }))
    return envelope(filter(menus))
  }),

  http.post(`${API}/menus`, async ({ request }) => {
    const body = (await request.json()) as Partial<MenuNode>
    const node = toMenuNode({
      ...body,
      m_menus_id: maxMenuId(menus) + 1,
      children: [],
    })
    appendMenu(node)
    sortMenuTree(menus)
    return HttpResponse.json(
      { success: true, message: 'Menu dibuat.', data: node },
      { status: 201 }
    )
  }),

  http.patch(`${API}/menus/:id`, async ({ params, request }) => {
    const id = Number(params.id)
    const node = findMenu(menus, id)
    if (!node) {
      return errorResponse(404, 'NOT_FOUND', 'Menu tidak ditemukan.')
    }
    const body = (await request.json()) as Partial<MenuNode>
    const previousParentId = node.parent_id ?? null
    const nextParentId =
      body.parent_id !== undefined ? body.parent_id : previousParentId
    if (nextParentId === id) {
      return errorResponse(
        422,
        'VALIDATION_ERROR',
        'Menu tidak dapat menjadi parent dirinya sendiri.'
      )
    }

    Object.assign(
      node,
      body,
      menuPermissionInfo(
        body.permission_id !== undefined
          ? body.permission_id
          : (node.permission_id ?? null)
      )
    )
    if (nextParentId !== previousParentId) {
      const detached = detachMenu(menus, id)
      if (detached) {
        detached.parent_id = nextParentId
        appendMenu(detached)
      }
    }
    sortMenuTree(menus)
    return envelope(node)
  }),

  http.delete(`${API}/menus/:id`, ({ params }) => {
    const removed = removeMenu(menus, Number(params.id))
    return removed > 0
      ? new HttpResponse(null, { status: 204 })
      : errorResponse(404, 'NOT_FOUND', 'Menu tidak ditemukan.')
  }),

  http.post(`${API}/menus/bulk-delete`, async ({ request }) => {
    const body = (await request.json()) as { ids: number[] }
    let deleted = 0
    for (const id of body.ids) deleted += removeMenu(menus, id)
    return envelope({ deleted })
  }),

  http.put(`${API}/menus/reorder`, async ({ request }) => {
    const body = (await request.json()) as {
      items: Array<{ id: number; sort_order: number }>
    }
    for (const item of body.items) {
      const node = findMenu(menus, item.id)
      if (node) node.sort_order = item.sort_order
    }
    sortMenuTree(menus)
    return new HttpResponse(null, { status: 204 })
  }),
]

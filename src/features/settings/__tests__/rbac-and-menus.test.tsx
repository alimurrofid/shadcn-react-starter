import { I18nextProvider } from 'react-i18next'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import * as accessService from '@/api/services/access'
import * as menusService from '@/api/services/menus'
import * as permissionsService from '@/api/services/permissions'
import * as rolesService from '@/api/services/roles'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { useAuthStore } from '@/stores/auth-store'
import { TooltipProvider } from '@/components/ui/tooltip'
import { MenusPage } from '../menus'
import { RolePermissionsPage } from '../role-permissions'
import { UserAccessPage } from '../user-access'

vi.mock('@/api/services/access', () => ({
  listRolePermissions: vi.fn(),
  listRolePermissionsTable: vi.fn(),
  setRolePermissions: vi.fn(),
  listUserAccess: vi.fn(),
  setUserAccess: vi.fn(),
}))

vi.mock('@/api/services/roles', () => ({
  listRoles: vi.fn(),
  listAllRoles: vi.fn(),
  getRole: vi.fn(),
  createRole: vi.fn(),
  updateRole: vi.fn(),
  deleteRole: vi.fn(),
  bulkDeleteRoles: vi.fn(),
}))

vi.mock('@/api/services/permissions', () => ({
  listPermissions: vi.fn(),
  listAllPermissions: vi.fn(),
  createPermission: vi.fn(),
  updatePermission: vi.fn(),
  deletePermission: vi.fn(),
  bulkDeletePermissions: vi.fn(),
}))

vi.mock('@/api/services/menus', () => ({
  getMenuTree: vi.fn(),
  createMenu: vi.fn(),
  updateMenu: vi.fn(),
  deleteMenu: vi.fn(),
  bulkDeleteMenus: vi.fn(),
  reorderMenus: vi.fn(),
}))

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    useSearch: () => ({}),
  }
})

function renderWithProviders(node: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={client}>
        <TooltipProvider>{node}</TooltipProvider>
      </QueryClientProvider>
    </I18nextProvider>
  )
}

const samplePermissions = [
  {
    m_permissions_id: 1,
    code: 'dashboard.view',
    name: 'View Dashboard',
    group_name: 'dashboard',
    description: null,
    is_active: true,
    roles_count: 1,
    users_count: 0,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: null,
  },
  {
    m_permissions_id: 2,
    code: 'products.view',
    name: 'View Products',
    group_name: 'products',
    description: null,
    is_active: true,
    roles_count: 0,
    users_count: 0,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: null,
  },
]

describe('RBAC and Menu Management pages', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setAppLocale(DEFAULT_LOCALE)
    useAuthStore.setState({
      isAuthenticated: true,
      user: {
        m_users_id: 1,
        name: 'Main Admin',
        username: 'admin',
        email: 'admin@example.com',
        phone: null,
        address: null,
        is_active: true,
        last_login_at: null,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: null,
      },
      permissions: [
        'settings.role-permissions.view',
        'settings.role-permissions.update',
        'settings.user-access.view',
        'settings.user-access.update',
        'settings.roles.view',
        'settings.permissions.view',
        'settings.menus.view',
        'settings.menus.create',
        'settings.menus.update',
        'settings.menus.delete',
      ],
      refreshMe: vi.fn().mockResolvedValue(true),
    })
  })

  it('views and updates role permissions while locking super-admin', async () => {
    vi.mocked(accessService.listRolePermissionsTable).mockResolvedValue({
      data: [
        {
          m_roles_id: 1,
          code: 'super-admin',
          name: 'Super Admin',
          is_active: true,
          is_super_admin: true,
          permissions_count: 1,
          users_count: 1,
          permission_ids: [1],
        },
        {
          m_roles_id: 2,
          code: 'admin',
          name: 'Admin',
          is_active: true,
          is_super_admin: false,
          permissions_count: 1,
          users_count: 1,
          permission_ids: [1],
        },
      ],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 2 },
    })
    vi.mocked(permissionsService.listAllPermissions).mockResolvedValue(
      samplePermissions
    )
    vi.mocked(accessService.setRolePermissions).mockResolvedValue({
      m_roles_id: 2,
      code: 'admin',
      name: 'Admin',
      description: null,
      is_active: true,
      is_super_admin: false,
      permissions_count: 2,
      users_count: 1,
      permission_ids: [1, 2],
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: null,
    })

    await renderWithProviders(<RolePermissionsPage />)

    await expect
      .element(page.getByText('Admin', { exact: true }))
      .toBeInTheDocument()

    const editButtons = page.getByRole('button', { name: 'Edit Permissions' })
    await expect.element(editButtons.nth(0)).toBeDisabled()
    await userEvent.click(editButtons.nth(1))

    await expect
      .element(page.getByRole('heading', { name: 'Permissions — Admin' }))
      .toBeInTheDocument()

    await expect
      .element(page.getByText('products', { exact: true }))
      .toBeInTheDocument()
    const groupButtons = page.getByRole('button', { name: 'Select Group' })
    await userEvent.click(groupButtons.nth(0))
    await userEvent.click(page.getByRole('button', { name: 'Save' }))

    await vi.waitFor(() =>
      expect(accessService.setRolePermissions).toHaveBeenCalledWith(2, [1, 2])
    )
  })

  it('keeps the default role name sort neutral and always offers Clear Sorting', async () => {
    vi.mocked(accessService.listRolePermissionsTable).mockResolvedValue({
      data: [
        {
          m_roles_id: 2,
          code: 'admin',
          name: 'Admin',
          is_active: true,
          is_super_admin: false,
          permissions_count: 1,
          users_count: 1,
          permission_ids: [1],
        },
      ],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    })
    vi.mocked(permissionsService.listAllPermissions).mockResolvedValue(
      samplePermissions
    )

    await renderWithProviders(<RolePermissionsPage />)

    await expect
      .element(page.getByText('Admin', { exact: true }))
      .toBeInTheDocument()

    const roleNameOptions = page.getByRole('button', {
      name: 'Column options for Role Name',
    })
    expect(
      roleNameOptions.element().querySelector('.lucide-chevrons-up-down')
    ).not.toBeNull()
    expect(
      roleNameOptions.element().querySelector('.lucide-arrow-up')
    ).toBeNull()
    expect(
      roleNameOptions.element().querySelector('.lucide-arrow-down')
    ).toBeNull()

    await userEvent.click(roleNameOptions)
    await expect
      .element(page.getByRole('menuitem', { name: 'Clear Sorting' }))
      .toBeInTheDocument()

    await userEvent.click(page.getByRole('menuitem', { name: 'Clear Sorting' }))
    await expect
      .element(page.getByRole('menuitem', { name: 'Clear Sorting' }))
      .not.toBeInTheDocument()
  })

  it('updates user direct permissions with grouped checkboxes from UserAccessPage dialog', async () => {
    vi.mocked(accessService.listUserAccess).mockResolvedValue({
      data: [
        {
          m_users_id: 2,
          name: 'Operator One',
          username: 'operator1',
          email: 'op@example.com',
          is_active: true,
          roles: [{ m_roles_id: 2, code: 'admin', name: 'Admin' }],
          direct_permission_ids: [1],
          effective_permissions: ['dashboard.view'],
        },
      ],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    })
    vi.mocked(rolesService.listAllRoles).mockResolvedValue([])
    vi.mocked(permissionsService.listAllPermissions).mockResolvedValue(
      samplePermissions
    )
    vi.mocked(accessService.setUserAccess).mockResolvedValue({
      m_users_id: 2,
      name: 'Operator One',
      username: 'operator1',
      email: 'op@example.com',
      is_active: true,
      roles: [{ m_roles_id: 2, code: 'admin', name: 'Admin' }],
      direct_permission_ids: [1, 2],
      effective_permissions: ['dashboard.view', 'products.view'],
    })

    await renderWithProviders(<UserAccessPage />)

    await expect.element(page.getByText('Operator One')).toBeInTheDocument()
    await userEvent.click(
      page.getByRole('button', { name: 'Manage Direct Permissions' })
    )
    await expect
      .element(
        page.getByRole('heading', {
          name: 'Manage Direct Permissions: Operator One',
        })
      )
      .toBeInTheDocument()

    await expect
      .element(page.getByText('products', { exact: true }))
      .toBeInTheDocument()
    const groupButtons = page.getByRole('button', { name: 'Select Group' })
    await userEvent.click(groupButtons.nth(0))
    await userEvent.click(
      page.getByRole('button', { name: 'Save Direct Permissions' })
    )

    await vi.waitFor(() =>
      expect(accessService.setUserAccess).toHaveBeenCalledWith(2, {
        roles: [2],
        direct_permissions: [1, 2],
      })
    )
  })

  it('updates user roles from UserAccessPage dialog', async () => {
    vi.mocked(accessService.listUserAccess).mockResolvedValue({
      data: [
        {
          m_users_id: 2,
          name: 'Operator One',
          username: 'operator1',
          email: 'op@example.com',
          is_active: true,
          roles: [{ m_roles_id: 2, code: 'admin', name: 'Admin' }],
          direct_permission_ids: [1],
          effective_permissions: ['dashboard.view'],
        },
      ],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    })
    vi.mocked(rolesService.listAllRoles).mockResolvedValue([
      {
        m_roles_id: 2,
        code: 'admin',
        name: 'Admin',
        description: null,
        is_active: true,
        is_super_admin: false,
        permissions_count: 1,
        users_count: 1,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: null,
      },
      {
        m_roles_id: 3,
        code: 'operator',
        name: 'Operator',
        description: null,
        is_active: true,
        is_super_admin: false,
        permissions_count: 1,
        users_count: 0,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: null,
      },
    ])
    vi.mocked(permissionsService.listAllPermissions).mockResolvedValue(
      samplePermissions
    )
    vi.mocked(accessService.setUserAccess).mockResolvedValue({
      m_users_id: 2,
      name: 'Operator One',
      username: 'operator1',
      email: 'op@example.com',
      is_active: true,
      roles: [
        { m_roles_id: 2, code: 'admin', name: 'Admin' },
        { m_roles_id: 3, code: 'operator', name: 'Operator' },
      ],
      direct_permission_ids: [1],
      effective_permissions: ['dashboard.view'],
    })

    await renderWithProviders(<UserAccessPage />)

    await expect.element(page.getByText('Operator One')).toBeInTheDocument()
    await userEvent.click(page.getByRole('button', { name: 'Manage Roles' }))
    await userEvent.click(page.getByText('operator', { exact: true }))
    await userEvent.click(page.getByRole('button', { name: 'Save Roles' }))

    await vi.waitFor(() =>
      expect(accessService.setUserAccess).toHaveBeenCalledWith(2, {
        roles: [2, 3],
        direct_permissions: [1],
      })
    )
  })

  it('renders menu tree and requires DELETE confirmation on bulk delete', async () => {
    vi.mocked(menusService.getMenuTree).mockResolvedValue([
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
    ])
    vi.mocked(permissionsService.listAllPermissions).mockResolvedValue(
      samplePermissions
    )
    vi.mocked(menusService.bulkDeleteMenus).mockResolvedValue({ deleted: 1 })

    await renderWithProviders(<MenusPage />)

    await expect
      .element(page.getByText('Dashboard', { exact: true }))
      .toBeInTheDocument()

    const checkboxes = page.getByRole('checkbox')
    await userEvent.click(checkboxes.nth(1))
    await userEvent.click(page.getByRole('button', { name: 'Delete Selected' }))

    const confirmBtn = page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Delete' })
    await expect.element(confirmBtn).toBeDisabled()

    await userEvent.fill(page.getByPlaceholder('DELETE'), 'DELETE')
    await expect.element(confirmBtn).toBeEnabled()
    await userEvent.click(confirmBtn)

    await vi.waitFor(() =>
      expect(menusService.bulkDeleteMenus).toHaveBeenCalledWith([1])
    )
  })

  it('creates a menu using searchable parent select and required permission & sort order', async () => {
    vi.mocked(menusService.getMenuTree).mockResolvedValue([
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
    ])
    vi.mocked(permissionsService.listAllPermissions).mockResolvedValue(
      samplePermissions
    )
    vi.mocked(menusService.createMenu).mockResolvedValue({
      m_menus_id: 2,
      code: 'reports',
      name: 'Reports',
      url: '/reports',
      icon: null,
      parent_id: 1,
      sort_order: 1,
      permission_id: 2,
      permission_code: 'products.view',
      is_active: true,
      children: [],
    })

    await renderWithProviders(<MenusPage />)

    await expect
      .element(page.getByText('Dashboard', { exact: true }))
      .toBeInTheDocument()

    await userEvent.click(page.getByRole('button', { name: 'Add Menu' }))
    await userEvent.fill(page.getByLabelText(/Menu Code/), 'reports')
    await userEvent.fill(page.getByLabelText(/Menu Name/), 'Reports')
    await userEvent.fill(page.getByLabelText('Route URL'), '/reports')

    await userEvent.click(page.getByRole('combobox', { name: 'Parent Menu' }))
    await userEvent.click(page.getByRole('option', { name: /Dashboard/i }))

    await userEvent.click(page.getByRole('button', { name: 'Add' }))
    await expect
      .element(page.getByText('Permission is required.'))
      .toBeInTheDocument()
    expect(menusService.createMenu).not.toHaveBeenCalled()

    await userEvent.click(page.getByRole('combobox', { name: 'Permission' }))
    await expect
      .element(page.getByRole('option', { name: /Root/i }))
      .not.toBeInTheDocument()
    await userEvent.click(page.getByRole('option', { name: /products\.view/i }))

    await userEvent.click(page.getByRole('button', { name: 'Add' }))

    await vi.waitFor(() =>
      expect(menusService.createMenu).toHaveBeenCalledWith({
        code: 'reports',
        name: 'Reports',
        url: '/reports',
        icon: null,
        parent_id: 1,
        permission_id: 2,
        sort_order: 1,
        is_active: true,
      })
    )
  })

  it('gates option queries by permission and surfaces inline warnings on missing permission or error', async () => {
    useAuthStore.setState({
      permissions: ['settings.user-access.view', 'settings.user-access.update'],
    })
    vi.mocked(accessService.listUserAccess).mockResolvedValue({
      data: [],
      meta: { current_page: 1, last_page: 0, per_page: 10, total: 0 },
    })

    const unpermitted = await renderWithProviders(<UserAccessPage />)
    await expect
      .element(
        page.getByText(/You do not have permission to view role options/i)
      )
      .toBeInTheDocument()
    await expect
      .element(
        page.getByText(/You do not have permission to view permission options/i)
      )
      .toBeInTheDocument()
    expect(rolesService.listAllRoles).not.toHaveBeenCalled()
    expect(permissionsService.listAllPermissions).not.toHaveBeenCalled()
    await unpermitted.unmount()

    useAuthStore.setState({
      permissions: ['settings.menus.view', 'settings.permissions.view'],
    })
    vi.mocked(menusService.getMenuTree).mockResolvedValue([])
    vi.mocked(permissionsService.listAllPermissions).mockRejectedValueOnce(
      new Error('Server failed')
    )

    await renderWithProviders(<MenusPage />)
    await expect
      .element(page.getByText(/Failed to load permission options/i))
      .toBeInTheDocument()
    await expect
      .element(page.getByRole('button', { name: 'Retry' }))
      .toBeInTheDocument()
  })

  it('keeps inactive assigned roles tagged and shows selfSuperAdminNote only for super-admin self', async () => {
    vi.mocked(accessService.listUserAccess).mockResolvedValue({
      data: [
        {
          m_users_id: 1,
          name: 'Main Admin',
          username: 'admin',
          email: 'admin@example.com',
          is_active: true,
          roles: [{ m_roles_id: 9, code: 'legacy', name: 'Legacy Role' }],
          direct_permission_ids: [],
          effective_permissions: [],
        },
      ],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    })
    vi.mocked(rolesService.listAllRoles).mockResolvedValue([
      {
        m_roles_id: 9,
        code: 'legacy',
        name: 'Legacy Role',
        description: null,
        is_active: false,
        is_super_admin: false,
        permissions_count: 0,
        users_count: 1,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: null,
      },
    ])
    vi.mocked(permissionsService.listAllPermissions).mockResolvedValue([])

    const view = await renderWithProviders(<UserAccessPage />)
    await expect.element(page.getByText('Main Admin')).toBeInTheDocument()
    await userEvent.click(page.getByRole('button', { name: 'Manage Roles' }))

    await expect
      .element(page.getByText('Legacy Role (Inactive)'))
      .toBeInTheDocument()
    await expect
      .element(page.getByText(/You cannot remove your own Super Admin role/i))
      .not.toBeInTheDocument()
    await view.unmount()

    vi.mocked(accessService.listUserAccess).mockResolvedValue({
      data: [
        {
          m_users_id: 1,
          name: 'Main Admin',
          username: 'admin',
          email: 'admin@example.com',
          is_active: true,
          roles: [{ m_roles_id: 1, code: 'super-admin', name: 'Super Admin' }],
          direct_permission_ids: [],
          effective_permissions: [],
        },
      ],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    })
    vi.mocked(rolesService.listAllRoles).mockResolvedValue([
      {
        m_roles_id: 1,
        code: 'super-admin',
        name: 'Super Admin',
        description: null,
        is_active: true,
        is_super_admin: true,
        permissions_count: 10,
        users_count: 1,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: null,
      },
    ])

    await renderWithProviders(<UserAccessPage />)
    await expect.element(page.getByText('Main Admin')).toBeInTheDocument()
    await userEvent.click(page.getByRole('button', { name: 'Manage Roles' }))

    await expect
      .element(page.getByText(/You cannot remove your own Super Admin role/i))
      .toBeInTheDocument()
  })
})

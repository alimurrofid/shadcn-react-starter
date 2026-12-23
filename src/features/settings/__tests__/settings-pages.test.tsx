import { useSyncExternalStore } from 'react'
import { I18nextProvider } from 'react-i18next'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import * as authService from '@/api/services/auth'
import * as permissionsService from '@/api/services/permissions'
import * as rolesService from '@/api/services/roles'
import * as usersService from '@/api/services/users'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { useAuthStore } from '@/stores/auth-store'
import { TooltipProvider } from '@/components/ui/tooltip'
import { PermissionsPage } from '../permissions'
import { SettingsProfile } from '../profile'
import { RolesPage } from '../roles'
import { UsersPage } from '../users'

vi.mock('@/api/services/auth', () => ({
  updateProfile: vi.fn(),
  changePassword: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  fetchMe: vi.fn(),
  fetchCsrf: vi.fn(),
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

vi.mock('@/api/services/users', () => ({
  listUsers: vi.fn(),
  getUser: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  deleteUser: vi.fn(),
  bulkDeleteUsers: vi.fn(),
}))

let mockRouterSearch: Record<string, unknown> = {}
const routerSearchListeners = new Set<() => void>()

function updateMockRouterSearch(next: Record<string, unknown>) {
  mockRouterSearch = next
  for (const listener of routerSearchListeners) listener()
}

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    useNavigate:
      () =>
      (opts: {
        search?: (prev: Record<string, unknown>) => Record<string, unknown>
      }) => {
        if (typeof opts?.search === 'function') {
          updateMockRouterSearch(opts.search(mockRouterSearch))
        }
        return Promise.resolve()
      },
    useSearch: () =>
      useSyncExternalStore(
        (listener) => {
          routerSearchListeners.add(listener)
          return () => routerSearchListeners.delete(listener)
        },
        () => mockRouterSearch
      ),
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

const sampleRole = {
  m_roles_id: 1,
  code: 'super-admin',
  name: 'Super Admin',
  description: 'Full access',
  is_active: true,
  is_super_admin: true,
  permissions_count: 10,
  users_count: 1,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: null,
}

const samplePermission = {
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
}

const sampleUserRow = {
  m_users_id: 2,
  name: 'Operator One',
  username: 'operator1',
  email: 'operator1@example.com',
  phone: '08123456789',
  address: null,
  is_active: true,
  last_login_at: null,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: null,
}

describe('Settings profile, users, roles, and permissions pages', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRouterSearch = {}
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
        'settings.users.view',
        'settings.users.create',
        'settings.users.update',
        'settings.users.delete',
        'settings.roles.view',
        'settings.roles.create',
        'settings.roles.update',
        'settings.roles.delete',
        'settings.permissions.view',
        'settings.permissions.create',
        'settings.permissions.update',
        'settings.permissions.delete',
      ],
      refreshMe: vi.fn().mockResolvedValue(true),
    })
  })

  it('submits profile update and validates password mismatch before calling changePassword', async () => {
    vi.mocked(authService.updateProfile).mockResolvedValue({
      m_users_id: 1,
      name: 'Updated Admin',
      username: 'admin',
      email: 'admin@example.com',
      phone: null,
      address: null,
      is_active: true,
      last_login_at: null,
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: null,
    })
    vi.mocked(authService.changePassword).mockResolvedValue(undefined)

    await renderWithProviders(<SettingsProfile />)

    const nameInput = page.getByLabelText(/Full Name/)
    await userEvent.clear(nameInput)
    await userEvent.fill(nameInput, 'Updated Admin')
    await userEvent.click(page.getByRole('button', { name: 'Save Profile' }))

    await vi.waitFor(() =>
      expect(authService.updateProfile).toHaveBeenCalledWith({
        name: 'Updated Admin',
        username: 'admin',
        email: 'admin@example.com',
        phone: null,
        address: null,
      })
    )

    await userEvent.fill(
      page.getByLabelText(/Current Password/),
      'old-secret-pw'
    )
    await userEvent.fill(
      page.getByLabelText(/^New Password/),
      'new-strong-password'
    )
    await userEvent.fill(
      page.getByLabelText(/Confirm New Password/),
      'mismatch-password'
    )
    await userEvent.click(page.getByRole('button', { name: 'Save Password' }))

    await expect
      .element(page.getByText('New password confirmation does not match.'))
      .toBeInTheDocument()
    expect(authService.changePassword).not.toHaveBeenCalled()
  })

  it('renders roles table, protects super-admin delete, and creates a role', async () => {
    vi.mocked(rolesService.listRoles).mockResolvedValue({
      data: [sampleRole],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    })
    vi.mocked(rolesService.createRole).mockResolvedValue({
      ...sampleRole,
      m_roles_id: 2,
      code: 'auditor',
      name: 'Auditor',
      is_super_admin: false,
    })

    await renderWithProviders(<RolesPage />)

    await expect
      .element(page.getByText('Super Admin', { exact: true }).first())
      .toBeInTheDocument()
    await expect
      .element(page.getByRole('button', { name: 'Delete' }))
      .toBeDisabled()

    await userEvent.click(page.getByRole('button', { name: 'Add Role' }))
    await userEvent.fill(page.getByLabelText(/Role Code/), 'auditor')
    await userEvent.fill(
      page.getByRole('textbox', { name: /Role Name/ }),
      'Auditor'
    )
    await userEvent.click(page.getByRole('button', { name: 'Add' }))

    await vi.waitFor(() =>
      expect(rolesService.createRole).toHaveBeenCalledWith({
        code: 'auditor',
        name: 'Auditor',
        description: null,
        is_active: true,
      })
    )
  })

  it('renders permissions and users and supports delete confirmations', async () => {
    vi.mocked(permissionsService.listPermissions).mockResolvedValue({
      data: [samplePermission],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    })
    vi.mocked(permissionsService.deletePermission).mockResolvedValue(undefined)

    const permView = await renderWithProviders(<PermissionsPage />)
    await expect.element(page.getByText('View Products')).toBeInTheDocument()

    await userEvent.click(page.getByRole('button', { name: 'Delete' }))
    await userEvent.click(
      page.getByRole('alertdialog').getByRole('button', { name: 'Delete' })
    )
    await vi.waitFor(() =>
      expect(permissionsService.deletePermission).toHaveBeenCalledWith(2)
    )
    await permView.unmount()

    vi.mocked(usersService.listUsers).mockResolvedValue({
      data: [sampleUserRow],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    })
    vi.mocked(usersService.deleteUser).mockResolvedValue(undefined)

    await renderWithProviders(<UsersPage />)
    await expect.element(page.getByText('Operator One')).toBeInTheDocument()
    await userEvent.click(page.getByRole('button', { name: 'Delete' }))
    await userEvent.click(
      page.getByRole('alertdialog').getByRole('button', { name: 'Delete' })
    )
    await vi.waitFor(() =>
      expect(usersService.deleteUser).toHaveBeenCalledWith(2)
    )
  })

  it('sorts description asc/desc and updates header sort arrow on Roles and Permissions', async () => {
    vi.mocked(rolesService.listRoles).mockResolvedValue({
      data: [sampleRole],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    })

    const rolesView = await renderWithProviders(<RolesPage />)
    await expect
      .element(page.getByText('Super Admin', { exact: true }).first())
      .toBeInTheDocument()

    const roleDescBtn = page.getByRole('button', {
      name: 'Column options for Description',
    })
    expect(
      roleDescBtn.element().querySelector('.lucide-chevrons-up-down')
    ).not.toBeNull()

    await userEvent.click(roleDescBtn)
    await userEvent.click(page.getByRole('menuitem', { name: 'Asc' }))
    await vi.waitFor(() =>
      expect(rolesService.listRoles).toHaveBeenLastCalledWith(
        expect.objectContaining({ sort: 'description', dir: 'asc' }),
        expect.anything()
      )
    )
    expect(
      roleDescBtn.element().querySelector('.lucide-arrow-up')
    ).not.toBeNull()

    await userEvent.click(roleDescBtn)
    await userEvent.click(page.getByRole('menuitem', { name: 'Desc' }))
    await vi.waitFor(() =>
      expect(rolesService.listRoles).toHaveBeenLastCalledWith(
        expect.objectContaining({ sort: 'description', dir: 'desc' }),
        expect.anything()
      )
    )
    expect(
      roleDescBtn.element().querySelector('.lucide-arrow-down')
    ).not.toBeNull()
    await rolesView.unmount()

    mockRouterSearch = {}
    vi.mocked(permissionsService.listPermissions).mockResolvedValue({
      data: [samplePermission],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    })

    await renderWithProviders(<PermissionsPage />)
    await expect.element(page.getByText('View Products')).toBeInTheDocument()

    const permDescBtn = page.getByRole('button', {
      name: 'Column options for Description',
    })
    expect(
      permDescBtn.element().querySelector('.lucide-chevrons-up-down')
    ).not.toBeNull()

    await userEvent.click(permDescBtn)
    await userEvent.click(page.getByRole('menuitem', { name: 'Asc' }))
    await vi.waitFor(() =>
      expect(permissionsService.listPermissions).toHaveBeenLastCalledWith(
        expect.objectContaining({ sort: 'description', dir: 'asc' }),
        expect.anything()
      )
    )
    expect(
      permDescBtn.element().querySelector('.lucide-arrow-up')
    ).not.toBeNull()

    await userEvent.click(permDescBtn)
    await userEvent.click(page.getByRole('menuitem', { name: 'Desc' }))
    await vi.waitFor(() =>
      expect(permissionsService.listPermissions).toHaveBeenLastCalledWith(
        expect.objectContaining({ sort: 'description', dir: 'desc' }),
        expect.anything()
      )
    )
    expect(
      permDescBtn.element().querySelector('.lucide-arrow-down')
    ).not.toBeNull()
  })
})

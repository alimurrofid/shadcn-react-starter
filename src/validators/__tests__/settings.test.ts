import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { createRolePermissionsSchema, createUserAccessSchema } from '../access'
import { createSignInSchema } from '../auth'
import {
  createMenuFormSchema,
  toCreateMenuPayload,
  toMenuFormValues,
} from '../menu'
import {
  createPermissionFormSchema,
  toCreatePermissionPayload,
  toUpdatePermissionPayload,
} from '../permission'
import {
  createPasswordSchema,
  createProfileFormSchema,
  toProfilePayload,
} from '../profile'
import {
  createRoleFormSchema,
  toCreateRolePayload,
  toUpdateRolePayload,
} from '../role'
import {
  createUserFormSchema,
  toCreateUserPayload,
  toUpdateUserPayload,
} from '../user'

describe('settings validators', () => {
  beforeEach(() => {
    setAppLocale(DEFAULT_LOCALE)
  })

  it('validates and transforms profile and password schemas', () => {
    const profileForm = createProfileFormSchema(i18n.t)
    expect(
      profileForm.safeParse({
        name: 'Main Admin',
        username: 'Admin.One',
        email: '',
        phone: ' ',
        address: '',
      }).success
    ).toBe(true)

    expect(
      toProfilePayload(
        {
          name: ' Main Admin ',
          username: ' Admin.One ',
          email: '',
          phone: ' ',
          address: '',
        },
        i18n.t
      )
    ).toEqual({
      name: 'Main Admin',
      username: 'admin.one',
      email: null,
      phone: null,
      address: null,
    })

    const mismatch = createPasswordSchema(i18n.t).safeParse({
      current_password: 'old-password',
      password: 'new-strong-password',
      password_confirmation: 'different-password',
    })
    expect(mismatch.success).toBe(false)
    if (!mismatch.success) {
      expect(mismatch.error.issues[0]?.message).toBe(
        'New password confirmation does not match.'
      )
    }
  })

  it('validates user create vs edit password requirements', () => {
    expect(
      createUserFormSchema(i18n.t, 'create').safeParse({
        name: 'Budi',
        username: 'budi',
        email: '',
        phone: '',
        address: '',
        password: 'short',
        is_active: true,
      }).success
    ).toBe(false)

    expect(
      createUserFormSchema(i18n.t, 'edit').safeParse({
        name: 'Budi',
        username: 'budi',
        email: '',
        phone: '',
        address: '',
        password: '',
        is_active: true,
      }).success
    ).toBe(true)

    expect(
      toCreateUserPayload(
        {
          name: 'Budi',
          username: 'Budi.Santoso',
          email: 'budi@example.com',
          phone: '',
          address: '',
          password: 'super-secret-password',
          is_active: true,
        },
        i18n.t
      ).username
    ).toBe('budi.santoso')

    expect(
      toUpdateUserPayload(
        {
          name: 'Budi',
          username: 'budi',
          email: '',
          phone: '',
          address: '',
          password: '',
          is_active: false,
        },
        i18n.t
      ).password
    ).toBeUndefined()
  })

  it('validates and normalizes role, permission, menu, and access schemas', () => {
    expect(
      createRoleFormSchema(i18n.t).safeParse({
        code: 'a',
        name: 'A',
        description: '',
        is_active: true,
      }).success
    ).toBe(false)
    expect(
      toCreateRolePayload(
        {
          code: ' OPERATOR ',
          name: 'Operator',
          description: '',
          is_active: true,
        },
        i18n.t
      )
    ).toEqual({
      code: 'operator',
      name: 'Operator',
      description: null,
      is_active: true,
    })

    const updateRolePayload = toUpdateRolePayload(
      {
        code: 'OPERATOR',
        name: 'Operator',
        description: '',
        is_active: false,
      },
      i18n.t
    )
    expect(updateRolePayload).toEqual({
      name: 'Operator',
      description: null,
      is_active: false,
    })
    expect('code' in updateRolePayload).toBe(false)

    expect(
      createPermissionFormSchema(i18n.t).safeParse({
        code: 'products.export',
        name: 'Export Products',
        group_name: 'products',
        description: '',
        is_active: true,
      }).success
    ).toBe(true)
    expect(
      createPermissionFormSchema(i18n.t).safeParse({
        code: 'products.export',
        name: 'Export Products',
        group_name: '',
        description: '',
        is_active: true,
      }).success
    ).toBe(false)
    expect(
      toCreatePermissionPayload(
        {
          code: 'PRODUCTS.EXPORT',
          name: 'Export Products',
          group_name: 'products',
          description: '',
          is_active: true,
        },
        i18n.t
      )
    ).toMatchObject({
      code: 'products.export',
      group_name: 'products',
      description: null,
    })

    const updatePermissionPayload = toUpdatePermissionPayload(
      {
        code: 'PRODUCTS.EXPORT',
        name: 'Export Products',
        group_name: 'products',
        description: '',
        is_active: false,
      },
      i18n.t
    )
    expect(updatePermissionPayload).toEqual({
      name: 'Export Products',
      group_name: 'products',
      description: null,
      is_active: false,
    })
    expect('code' in updatePermissionPayload).toBe(false)

    expect(
      createMenuFormSchema(i18n.t).safeParse({
        code: 'products',
        name: 'Products',
        url: 'products',
        icon: '',
        parent_id: 'root',
        permission_id: 'none',
        sort_order: '1',
        is_active: true,
      }).success
    ).toBe(false)

    expect(
      createMenuFormSchema(i18n.t).safeParse({
        code: 'products',
        name: 'Products',
        url: '/products',
        icon: '',
        parent_id: 'root',
        permission_id: '',
        sort_order: '1',
        is_active: true,
      }).success
    ).toBe(false)

    expect(
      createMenuFormSchema(i18n.t).safeParse({
        code: 'products',
        name: 'Products',
        url: '/products',
        icon: '',
        parent_id: 'root',
        permission_id: '2',
        sort_order: '',
        is_active: true,
      }).success
    ).toBe(false)

    const defaults = toMenuFormValues(null)
    expect(defaults.permission_id).toBe('')
    expect(
      toCreateMenuPayload(
        {
          ...defaults,
          code: 'REPORTS',
          name: 'Reports',
          url: '/reports',
          permission_id: '2',
          sort_order: '3',
        },
        i18n.t
      )
    ).toEqual({
      code: 'reports',
      name: 'Reports',
      url: '/reports',
      icon: null,
      parent_id: null,
      permission_id: 2,
      sort_order: 3,
      is_active: true,
    })

    expect(
      createRolePermissionsSchema(i18n.t).safeParse({ permissions: [1, 2] })
        .success
    ).toBe(true)
    expect(
      createUserAccessSchema(i18n.t).safeParse({
        roles: [1],
        direct_permissions: [2, 3],
      }).success
    ).toBe(true)
  })

  it('rejects unsafe menu URLs and int32 overflow sort_order, and allows min(1) login password', () => {
    const menuSchema = createMenuFormSchema(i18n.t)
    const baseMenu = {
      code: 'safe',
      name: 'Safe',
      icon: '',
      parent_id: 'root',
      permission_id: '1',
      sort_order: '1',
      is_active: true,
    }

    expect(
      menuSchema.safeParse({ ...baseMenu, url: '//evil.example' }).success
    ).toBe(false)
    expect(
      menuSchema.safeParse({ ...baseMenu, url: '/\\evil.example' }).success
    ).toBe(false)
    expect(
      menuSchema.safeParse({ ...baseMenu, url: '/safe/path' }).success
    ).toBe(true)
    expect(
      menuSchema.safeParse({
        ...baseMenu,
        url: '/safe',
        sort_order: '2147483648',
      }).success
    ).toBe(false)

    const signInSchema = createSignInSchema(i18n.getFixedT(null, 'auth'))
    expect(
      signInSchema.safeParse({
        username: 'admin',
        password: 'x',
        remember: false,
      }).success
    ).toBe(true)
    expect(
      signInSchema.safeParse({
        username: 'admin',
        password: '',
        remember: false,
      }).success
    ).toBe(false)
  })
})

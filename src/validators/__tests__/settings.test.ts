import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { setAppLocale } from '@/plugins/i18n/setup'
import { createRolePermissionsSchema, createUserAccessSchema } from '../access'
import {
  createMenuFormSchema,
  toCreateMenuPayload,
  toMenuFormValues,
} from '../menu'
import {
  createPermissionFormSchema,
  toCreatePermissionPayload,
} from '../permission'
import {
  createPasswordSchema,
  createProfileFormSchema,
  toProfilePayload,
} from '../profile'
import { createRoleFormSchema, toCreateRolePayload } from '../role'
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
    const profileForm = createProfileFormSchema()
    expect(
      profileForm.safeParse({
        name: 'Admin Utama',
        username: 'Admin.One',
        email: '',
        phone: ' ',
        address: '',
      }).success
    ).toBe(true)

    expect(
      toProfilePayload({
        name: ' Admin Utama ',
        username: ' Admin.One ',
        email: '',
        phone: ' ',
        address: '',
      })
    ).toEqual({
      name: 'Admin Utama',
      username: 'admin.one',
      email: null,
      phone: null,
      address: null,
    })

    const mismatch = createPasswordSchema().safeParse({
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
      createUserFormSchema('create').safeParse({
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
      createUserFormSchema('edit').safeParse({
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
      toCreateUserPayload({
        name: 'Budi',
        username: 'Budi.Santoso',
        email: 'budi@example.com',
        phone: '',
        address: '',
        password: 'super-secret-password',
        is_active: true,
      }).username
    ).toBe('budi.santoso')

    expect(
      toUpdateUserPayload({
        name: 'Budi',
        username: 'budi',
        email: '',
        phone: '',
        address: '',
        password: '',
        is_active: false,
      }).password
    ).toBeUndefined()
  })

  it('validates and normalizes role, permission, menu, and access schemas', () => {
    expect(
      createRoleFormSchema().safeParse({
        code: 'a',
        name: 'A',
        description: '',
        is_active: true,
      }).success
    ).toBe(false)
    expect(
      toCreateRolePayload({
        code: ' OPERATOR ',
        name: 'Operator',
        description: '',
        is_active: true,
      })
    ).toEqual({
      code: 'operator',
      name: 'Operator',
      description: null,
      is_active: true,
    })

    expect(
      createPermissionFormSchema().safeParse({
        code: 'products.export',
        name: 'Export Products',
        group_name: 'products',
        description: '',
        is_active: true,
      }).success
    ).toBe(true)
    expect(
      createPermissionFormSchema().safeParse({
        code: 'products.export',
        name: 'Export Products',
        group_name: '',
        description: '',
        is_active: true,
      }).success
    ).toBe(false)
    expect(
      toCreatePermissionPayload({
        code: 'PRODUCTS.EXPORT',
        name: 'Export Products',
        group_name: 'products',
        description: '',
        is_active: true,
      })
    ).toMatchObject({
      code: 'products.export',
      group_name: 'products',
      description: null,
    })

    expect(
      createMenuFormSchema().safeParse({
        code: 'products',
        name: 'Produk',
        url: 'products',
        icon: '',
        parent_id: 'root',
        permission_id: 'none',
        sort_order: '1',
        is_active: true,
      }).success
    ).toBe(false)

    expect(
      createMenuFormSchema().safeParse({
        code: 'products',
        name: 'Produk',
        url: '/products',
        icon: '',
        parent_id: 'root',
        permission_id: '',
        sort_order: '1',
        is_active: true,
      }).success
    ).toBe(false)

    expect(
      createMenuFormSchema().safeParse({
        code: 'products',
        name: 'Produk',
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
      toCreateMenuPayload({
        ...defaults,
        code: 'REPORTS',
        name: 'Reports',
        url: '/reports',
        permission_id: '2',
        sort_order: '3',
      })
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
      createRolePermissionsSchema().safeParse({ permissions: [1, 2] }).success
    ).toBe(true)
    expect(
      createUserAccessSchema().safeParse({
        roles: [1],
        direct_permissions: [2, 3],
      }).success
    ).toBe(true)
  })
})

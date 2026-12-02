import { z } from 'zod'
import type { Translate } from './common'

export interface RolePermissionsFormValues {
  permissions: number[]
}

export interface UserAccessFormValues {
  roles: number[]
  direct_permissions: number[]
}

export function createRolePermissionsSchema(t: Translate) {
  return z.object({
    permissions: z.array(z.number().int()).max(
      500,
      t('common:validation.maxItems', {
        field: t('settings:rolePermissions.permissionsFieldLabel'),
        max: 500,
      })
    ),
  })
}

export function createUserAccessSchema(t: Translate) {
  return z.object({
    roles: z.array(z.number().int()).max(
      50,
      t('common:validation.maxItems', {
        field: t('settings:userAccess.rolesLabel'),
        max: 50,
      })
    ),
    direct_permissions: z.array(z.number().int()).max(
      100,
      t('common:validation.maxItems', {
        field: t('settings:userAccess.directPermissionsLabel'),
        max: 100,
      })
    ),
  })
}

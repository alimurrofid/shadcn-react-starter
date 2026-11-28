import { z } from 'zod'
import { i18n } from '@/plugins/i18n/setup'

export interface RolePermissionsFormValues {
  permissions: number[]
}

export interface UserAccessFormValues {
  roles: number[]
  direct_permissions: number[]
}

export function createRolePermissionsSchema() {
  return z.object({
    permissions: z.array(z.number().int()).max(
      500,
      i18n.t('common:validation.maxItems', {
        field: i18n.t('settings:rolePermissions.permissionsFieldLabel'),
        max: 500,
      })
    ),
  })
}

export function createUserAccessSchema() {
  return z.object({
    roles: z.array(z.number().int()).max(
      50,
      i18n.t('common:validation.maxItems', {
        field: i18n.t('settings:userAccess.rolesLabel'),
        max: 50,
      })
    ),
    direct_permissions: z.array(z.number().int()).max(
      100,
      i18n.t('common:validation.maxItems', {
        field: i18n.t('settings:userAccess.directPermissionsLabel'),
        max: 100,
      })
    ),
  })
}

import { z } from 'zod'
import type { CreateRoleRequest, Role, UpdateRoleRequest } from '@/types/api'
import { i18n } from '@/plugins/i18n/setup'
import {
  normalizedCodeInputSchema,
  normalizedCodeSchema,
  optionalInputText,
  optionalText,
  requiredText,
} from './common'

export interface RoleFormValues {
  code: string
  name: string
  description: string
  is_active: boolean
}

export function createRoleFormSchema() {
  return z.object({
    code: normalizedCodeInputSchema(
      i18n.t('settings:roles.form.codeLabel'),
      3,
      50
    ),
    name: requiredText(i18n.t('settings:roles.form.nameLabel'), 100),
    description: optionalInputText(
      i18n.t('settings:roles.form.descriptionLabel'),
      2000
    ),
    is_active: z.boolean(),
  })
}

function createRolePayloadSchema() {
  return z.object({
    code: normalizedCodeSchema(i18n.t('settings:roles.form.codeLabel'), 3, 50),
    name: requiredText(i18n.t('settings:roles.form.nameLabel'), 100),
    description: optionalText(
      i18n.t('settings:roles.form.descriptionLabel'),
      2000
    ),
    is_active: z.boolean(),
  })
}

export function toRoleFormValues(role?: Role | null): RoleFormValues {
  return {
    code: role?.code ?? '',
    name: role?.name ?? '',
    description: role?.description ?? '',
    is_active: role?.is_active ?? true,
  }
}

export function toCreateRolePayload(values: RoleFormValues): CreateRoleRequest {
  return createRolePayloadSchema().parse(values)
}

export function toUpdateRolePayload(values: RoleFormValues): UpdateRoleRequest {
  return createRolePayloadSchema().parse(values)
}

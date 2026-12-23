import { z } from 'zod'
import type { CreateRoleRequest, Role, UpdateRoleRequest } from '@/types/api'
import {
  type Translate,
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

export function createRoleFormSchema(t: Translate) {
  return z.object({
    code: normalizedCodeInputSchema(
      t,
      t('settings:roles.form.codeLabel'),
      3,
      50
    ),
    name: requiredText(t, t('settings:roles.form.nameLabel'), 100),
    description: optionalInputText(
      t,
      t('settings:roles.form.descriptionLabel'),
      2000
    ),
    is_active: z.boolean(),
  })
}

function createRolePayloadSchema(t: Translate) {
  return z.object({
    code: normalizedCodeSchema(t, t('settings:roles.form.codeLabel'), 3, 50),
    name: requiredText(t, t('settings:roles.form.nameLabel'), 100),
    description: optionalText(
      t,
      t('settings:roles.form.descriptionLabel'),
      2000
    ),
    is_active: z.boolean(),
  })
}

function createUpdateRolePayloadSchema(t: Translate) {
  return z.object({
    name: requiredText(t, t('settings:roles.form.nameLabel'), 100),
    description: optionalText(
      t,
      t('settings:roles.form.descriptionLabel'),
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

export function toCreateRolePayload(
  values: RoleFormValues,
  t: Translate
): CreateRoleRequest {
  const payload = createRolePayloadSchema(t).parse(values)
  return payload satisfies CreateRoleRequest
}

export function toUpdateRolePayload(
  values: RoleFormValues,
  t: Translate
): UpdateRoleRequest {
  const payload = createUpdateRolePayloadSchema(t).parse(values)
  return payload satisfies UpdateRoleRequest
}

import { z } from 'zod'
import type {
  CreatePermissionRequest,
  Permission,
  UpdatePermissionRequest,
} from '@/types/api'
import {
  type Translate,
  normalizedCodeInputSchema,
  normalizedCodeSchema,
  optionalInputText,
  optionalText,
  requiredText,
} from './common'

export interface PermissionFormValues {
  code: string
  name: string
  group_name: string
  description: string
  is_active: boolean
}

export function createPermissionFormSchema(t: Translate) {
  return z.object({
    code: normalizedCodeInputSchema(
      t,
      t('settings:permissions.form.codeLabel'),
      3,
      100
    ),
    name: requiredText(t, t('settings:permissions.form.nameLabel'), 150),
    group_name: requiredText(
      t,
      t('settings:permissions.form.groupNameLabel'),
      100
    ),
    description: optionalInputText(
      t,
      t('settings:permissions.form.descriptionLabel'),
      2000
    ),
    is_active: z.boolean(),
  })
}

function createPermissionPayloadSchema(t: Translate) {
  return z.object({
    code: normalizedCodeSchema(
      t,
      t('settings:permissions.form.codeLabel'),
      3,
      100
    ),
    name: requiredText(t, t('settings:permissions.form.nameLabel'), 150),
    group_name: requiredText(
      t,
      t('settings:permissions.form.groupNameLabel'),
      100
    ),
    description: optionalText(
      t,
      t('settings:permissions.form.descriptionLabel'),
      2000
    ),
    is_active: z.boolean(),
  })
}

function createUpdatePermissionPayloadSchema(t: Translate) {
  return z.object({
    name: requiredText(t, t('settings:permissions.form.nameLabel'), 150),
    group_name: requiredText(
      t,
      t('settings:permissions.form.groupNameLabel'),
      100
    ),
    description: optionalText(
      t,
      t('settings:permissions.form.descriptionLabel'),
      2000
    ),
    is_active: z.boolean(),
  })
}

export function toPermissionFormValues(
  permission?: Permission | null
): PermissionFormValues {
  return {
    code: permission?.code ?? '',
    name: permission?.name ?? '',
    group_name: permission?.group_name ?? '',
    description: permission?.description ?? '',
    is_active: permission?.is_active ?? true,
  }
}

export function toCreatePermissionPayload(
  values: PermissionFormValues,
  t: Translate
): CreatePermissionRequest {
  const payload = createPermissionPayloadSchema(t).parse(values)
  return payload satisfies CreatePermissionRequest
}

export function toUpdatePermissionPayload(
  values: PermissionFormValues,
  t: Translate
): UpdatePermissionRequest {
  const payload = createUpdatePermissionPayloadSchema(t).parse(values)
  return payload satisfies UpdatePermissionRequest
}

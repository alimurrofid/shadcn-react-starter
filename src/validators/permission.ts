import { z } from 'zod'
import type {
  CreatePermissionRequest,
  Permission,
  UpdatePermissionRequest,
} from '@/types/api'
import { i18n } from '@/plugins/i18n/setup'
import {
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

export function createPermissionFormSchema() {
  return z.object({
    code: normalizedCodeInputSchema(
      i18n.t('settings:permissions.form.codeLabel'),
      3,
      100
    ),
    name: requiredText(i18n.t('settings:permissions.form.nameLabel'), 150),
    group_name: optionalInputText(
      i18n.t('settings:permissions.form.groupNameLabel'),
      100
    ),
    description: optionalInputText(
      i18n.t('settings:permissions.form.descriptionLabel'),
      2000
    ),
    is_active: z.boolean(),
  })
}

function createPermissionPayloadSchema() {
  return z.object({
    code: normalizedCodeSchema(
      i18n.t('settings:permissions.form.codeLabel'),
      3,
      100
    ),
    name: requiredText(i18n.t('settings:permissions.form.nameLabel'), 150),
    group_name: optionalText(
      i18n.t('settings:permissions.form.groupNameLabel'),
      100
    ),
    description: optionalText(
      i18n.t('settings:permissions.form.descriptionLabel'),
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
  values: PermissionFormValues
): CreatePermissionRequest {
  return createPermissionPayloadSchema().parse(values)
}

export function toUpdatePermissionPayload(
  values: PermissionFormValues
): UpdatePermissionRequest {
  return createPermissionPayloadSchema().parse(values)
}

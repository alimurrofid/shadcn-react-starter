import { z } from 'zod'
import type {
  CreateMenuRequest,
  MenuNode,
  UpdateMenuRequest,
} from '@/types/api'
import { i18n } from '@/plugins/i18n/setup'
import {
  normalizedCodeInputSchema,
  normalizedCodeSchema,
  optionalInputText,
  optionalText,
  requiredText,
} from './common'

export interface MenuFormValues {
  code: string
  name: string
  url: string
  icon: string
  parent_id: string
  permission_id: string
  sort_order: string
  is_active: boolean
}

export function createMenuFormSchema() {
  const urlLabel = i18n.t('settings:menus.form.urlLabel')
  const permissionLabel = i18n.t('settings:menus.form.permissionLabel')
  const sortLabel = i18n.t('settings:menus.form.sortOrderLabel')

  return z.object({
    code: normalizedCodeInputSchema(
      i18n.t('settings:menus.form.codeLabel'),
      2,
      50
    ),
    name: requiredText(i18n.t('settings:menus.form.nameLabel'), 100),
    url: z
      .string()
      .trim()
      .max(
        255,
        i18n.t('common:validation.maxLength', { field: urlLabel, max: 255 })
      )
      .refine(
        (value) => value === '' || value.startsWith('/'),
        i18n.t('common:validation.urlInvalid')
      ),
    icon: optionalInputText(i18n.t('settings:menus.form.iconLabel'), 50),
    parent_id: z.string(),
    permission_id: z
      .string()
      .trim()
      .min(1, i18n.t('common:validation.required', { field: permissionLabel }))
      .refine(
        (value) => {
          const parsed = Number(value)
          return Number.isInteger(parsed) && parsed > 0
        },
        i18n.t('common:validation.required', { field: permissionLabel })
      ),
    sort_order: z
      .string()
      .trim()
      .min(1, i18n.t('common:validation.required', { field: sortLabel }))
      .refine(
        (value) => Number.isFinite(Number(value)),
        i18n.t('common:validation.numberInvalid', { field: sortLabel })
      )
      .refine(
        (value) => Number.isInteger(Number(value)),
        i18n.t('common:validation.integerInvalid', { field: sortLabel })
      )
      .refine(
        (value) => Number(value) >= 0,
        i18n.t('common:validation.minZero', { field: sortLabel })
      ),
    is_active: z.boolean(),
  })
}

function createMenuPayloadSchema() {
  const urlLabel = i18n.t('settings:menus.form.urlLabel')
  const permissionLabel = i18n.t('settings:menus.form.permissionLabel')
  const sortLabel = i18n.t('settings:menus.form.sortOrderLabel')

  const menuUrl = z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? null : value,
    z
      .string()
      .trim()
      .min(
        1,
        i18n.t('common:validation.minLength', { field: urlLabel, min: 1 })
      )
      .max(
        255,
        i18n.t('common:validation.maxLength', { field: urlLabel, max: 255 })
      )
      .regex(/^\//, i18n.t('common:validation.urlInvalid'))
      .nullable()
      .transform((value) => value || null)
  )

  const optionalParentId = z.preprocess(
    (value) =>
      value === '' || value === 'root' || value === null || value === undefined
        ? null
        : Number(value),
    z.number().int().positive().nullable()
  )

  const requiredPermissionId = z
    .string()
    .trim()
    .min(1, i18n.t('common:validation.required', { field: permissionLabel }))
    .refine(
      (value) => {
        const parsed = Number(value)
        return Number.isInteger(parsed) && parsed > 0
      },
      i18n.t('common:validation.required', { field: permissionLabel })
    )
    .transform((value) => Number(value))

  const sortOrder = z
    .string()
    .trim()
    .min(1, i18n.t('common:validation.required', { field: sortLabel }))
    .refine(
      (value) => Number.isFinite(Number(value)),
      i18n.t('common:validation.numberInvalid', { field: sortLabel })
    )
    .transform((value) => Number(value))
    .pipe(
      z
        .number()
        .int(i18n.t('common:validation.integerInvalid', { field: sortLabel }))
        .min(0, i18n.t('common:validation.minZero', { field: sortLabel }))
    )

  return z.object({
    code: normalizedCodeSchema(i18n.t('settings:menus.form.codeLabel'), 2, 50),
    name: requiredText(i18n.t('settings:menus.form.nameLabel'), 100),
    url: menuUrl,
    icon: optionalText(i18n.t('settings:menus.form.iconLabel'), 50),
    parent_id: optionalParentId,
    permission_id: requiredPermissionId,
    sort_order: sortOrder,
    is_active: z.boolean(),
  })
}

export function toMenuFormValues(menu?: MenuNode | null): MenuFormValues {
  return {
    code: menu?.code ?? '',
    name: menu?.name ?? '',
    url: menu?.url ?? '',
    icon: menu?.icon ?? '',
    parent_id: menu?.parent_id ? String(menu.parent_id) : 'root',
    permission_id: menu?.permission_id ? String(menu.permission_id) : '',
    sort_order: String(menu?.sort_order ?? 0),
    is_active: menu?.is_active ?? true,
  }
}

export function toCreateMenuPayload(values: MenuFormValues): CreateMenuRequest {
  return createMenuPayloadSchema().parse(values)
}

export function toUpdateMenuPayload(values: MenuFormValues): UpdateMenuRequest {
  return createMenuPayloadSchema().parse(values)
}

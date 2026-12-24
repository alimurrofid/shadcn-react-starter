import { z } from 'zod'
import type {
  CreateMenuRequest,
  MenuNode,
  UpdateMenuRequest,
} from '@/types/api'
import { isSafeInternalPath } from '@/lib/redirect'
import {
  type Translate,
  normalizedCodeInputSchema,
  normalizedCodeSchema,
  optionalInputText,
  optionalText,
  requiredText,
} from './common'

const MAX_INT32 = 2147483647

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

export function createMenuFormSchema(t: Translate) {
  const urlLabel = t('settings:menus.form.urlLabel')
  const permissionLabel = t('settings:menus.form.permissionLabel')
  const sortLabel = t('settings:menus.form.sortOrderLabel')

  return z.object({
    code: normalizedCodeInputSchema(
      t,
      t('settings:menus.form.codeLabel'),
      2,
      50
    ),
    name: requiredText(t, t('settings:menus.form.nameLabel'), 100),
    url: z
      .string()
      .trim()
      .max(255, t('common:validation.maxLength', { field: urlLabel, max: 255 }))
      .refine(
        (value) => value === '' || isSafeInternalPath(value),
        t('common:validation.urlInvalid')
      ),
    icon: optionalInputText(t, t('settings:menus.form.iconLabel'), 50),
    parent_id: z.string(),
    permission_id: z
      .string()
      .trim()
      .min(1, t('common:validation.required', { field: permissionLabel }))
      .refine(
        (value) => {
          const parsed = Number(value)
          return Number.isInteger(parsed) && parsed > 0
        },
        t('common:validation.required', { field: permissionLabel })
      ),
    sort_order: z
      .string()
      .trim()
      .min(1, t('common:validation.required', { field: sortLabel }))
      .refine(
        (value) => Number.isFinite(Number(value)),
        t('common:validation.numberInvalid', { field: sortLabel })
      )
      .refine(
        (value) => Number.isInteger(Number(value)),
        t('common:validation.integerInvalid', { field: sortLabel })
      )
      .refine(
        (value) => Number(value) >= 0,
        t('common:validation.minZero', { field: sortLabel })
      )
      .refine(
        (value) => Number(value) <= MAX_INT32,
        t('common:validation.maxNumber', { field: sortLabel })
      ),
    is_active: z.boolean(),
  })
}

function createMenuPayloadSchema(t: Translate) {
  const urlLabel = t('settings:menus.form.urlLabel')
  const permissionLabel = t('settings:menus.form.permissionLabel')
  const sortLabel = t('settings:menus.form.sortOrderLabel')

  const menuUrl = z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim() === '' ? null : value,
    z
      .string()
      .trim()
      .min(1, t('common:validation.minLength', { field: urlLabel, min: 1 }))
      .max(255, t('common:validation.maxLength', { field: urlLabel, max: 255 }))
      .refine(isSafeInternalPath, t('common:validation.urlInvalid'))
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
    .min(1, t('common:validation.required', { field: permissionLabel }))
    .refine(
      (value) => {
        const parsed = Number(value)
        return Number.isInteger(parsed) && parsed > 0
      },
      t('common:validation.required', { field: permissionLabel })
    )
    .transform((value) => Number(value))

  const sortOrder = z
    .string()
    .trim()
    .min(1, t('common:validation.required', { field: sortLabel }))
    .refine(
      (value) => Number.isFinite(Number(value)),
      t('common:validation.numberInvalid', { field: sortLabel })
    )
    .transform((value) => Number(value))
    .pipe(
      z
        .number()
        .int(t('common:validation.integerInvalid', { field: sortLabel }))
        .min(0, t('common:validation.minZero', { field: sortLabel }))
        .max(MAX_INT32, t('common:validation.maxNumber', { field: sortLabel }))
    )

  return z.object({
    code: normalizedCodeSchema(t, t('settings:menus.form.codeLabel'), 2, 50),
    name: requiredText(t, t('settings:menus.form.nameLabel'), 100),
    url: menuUrl,
    icon: optionalText(t, t('settings:menus.form.iconLabel'), 50),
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

export function toCreateMenuPayload(
  values: MenuFormValues,
  t: Translate
): CreateMenuRequest {
  const payload = createMenuPayloadSchema(t).parse(values)
  return payload satisfies CreateMenuRequest
}

export function toUpdateMenuPayload(
  values: MenuFormValues,
  t: Translate
): UpdateMenuRequest {
  const payload = createMenuPayloadSchema(t).parse(values)
  return payload satisfies UpdateMenuRequest
}

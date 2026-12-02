import { z } from 'zod'
import type { TFunction } from 'i18next'

// i18next brands the namespace tuple, which makes a single translator type
// impossible to share across feature namespaces. The runtime contract is just
// `(key, options) => string`.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Translate = TFunction<any, any>

export const dataTableSearchSchema = z.object({
  page: z.coerce.number().int().positive().optional().catch(undefined),
  per_page: z.coerce.number().int().optional().catch(undefined),
  search: z.string().optional().catch(undefined),
  sort: z.string().optional().catch(undefined),
  dir: z.enum(['asc', 'desc']).optional().catch(undefined),
  filters: z.string().optional().catch(undefined),
})

export function requiredText(t: Translate, field: string, max: number) {
  return z
    .string()
    .trim()
    .min(1, t('common:validation.required', { field }))
    .max(max, t('common:validation.maxLength', { field, max }))
}

export function optionalText(t: Translate, field: string, max: number) {
  return z
    .string()
    .trim()
    .max(max, t('common:validation.maxLength', { field, max }))
    .transform((value) => value || null)
}

export function optionalInputText(t: Translate, field: string, max: number) {
  return z
    .string()
    .trim()
    .max(max, t('common:validation.maxLength', { field, max }))
}

export function normalizedCodeSchema(
  t: Translate,
  field: string,
  min: number,
  max: number
) {
  return z
    .string()
    .trim()
    .transform((value) => value.toLowerCase())
    .pipe(
      z
        .string()
        .min(min, t('common:validation.minLength', { field, min }))
        .max(max, t('common:validation.maxLength', { field, max }))
        .regex(/^[a-z0-9._-]+$/, t('common:validation.codePattern', { field }))
    )
}

export function normalizedCodeInputSchema(
  t: Translate,
  field: string,
  min: number,
  max: number
) {
  return z
    .string()
    .trim()
    .min(min, t('common:validation.minLength', { field, min }))
    .max(max, t('common:validation.maxLength', { field, max }))
    .refine(
      (value) => /^[a-z0-9._-]+$/.test(value.toLowerCase()),
      t('common:validation.codePattern', { field })
    )
}

export function createUserNameField(t: Translate) {
  return requiredText(t, t('settings:users.form.nameLabel'), 100)
}

export function createUsernameInputField(t: Translate) {
  const field = t('settings:users.form.usernameLabel')
  return z
    .string()
    .trim()
    .min(3, t('common:validation.minLength', { field, min: 3 }))
    .max(50, t('common:validation.maxLength', { field, max: 50 }))
    .regex(/^[\w.]+$/, t('common:validation.usernamePattern'))
}

export function createUsernameField(t: Translate) {
  return createUsernameInputField(t).transform((value) => value.toLowerCase())
}

export function createOptionalEmailInputField(t: Translate) {
  const field = t('settings:users.form.emailLabel')
  return z
    .string()
    .trim()
    .max(150, t('common:validation.maxLength', { field, max: 150 }))
    .refine(
      (value) => value === '' || z.email().safeParse(value).success,
      t('common:validation.emailInvalid')
    )
}

export function createOptionalEmailField(t: Translate) {
  return createOptionalEmailInputField(t).transform((value) => value || null)
}

export function createOptionalPhoneInputField(t: Translate) {
  return optionalInputText(t, t('settings:users.form.phoneLabel'), 30)
}

export function createOptionalPhoneField(t: Translate) {
  return optionalText(t, t('settings:users.form.phoneLabel'), 30)
}

export function createOptionalAddressInputField(t: Translate) {
  return optionalInputText(t, t('settings:users.form.addressLabel'), 2000)
}

export function createOptionalAddressField(t: Translate) {
  return optionalText(t, t('settings:users.form.addressLabel'), 2000)
}

import { z } from 'zod'
import { i18n } from '@/plugins/i18n/setup'

export const dataTableSearchSchema = z.object({
  page: z.coerce.number().int().positive().optional().catch(undefined),
  per_page: z.coerce.number().int().optional().catch(undefined),
  search: z.string().optional().catch(undefined),
  sort: z.string().optional().catch(undefined),
  dir: z.enum(['asc', 'desc']).optional().catch(undefined),
  filters: z.string().optional().catch(undefined),
})

export function requiredText(field: string, max: number) {
  return z
    .string()
    .trim()
    .min(1, i18n.t('common:validation.required', { field }))
    .max(max, i18n.t('common:validation.maxLength', { field, max }))
}

export function optionalText(field: string, max: number) {
  return z
    .string()
    .trim()
    .max(max, i18n.t('common:validation.maxLength', { field, max }))
    .transform((value) => value || null)
}

export function optionalInputText(field: string, max: number) {
  return z
    .string()
    .trim()
    .max(max, i18n.t('common:validation.maxLength', { field, max }))
}

export function normalizedCodeSchema(field: string, min: number, max: number) {
  return z
    .string()
    .trim()
    .transform((value) => value.toLowerCase())
    .pipe(
      z
        .string()
        .min(min, i18n.t('common:validation.minLength', { field, min }))
        .max(max, i18n.t('common:validation.maxLength', { field, max }))
        .regex(
          /^[a-z0-9._-]+$/,
          i18n.t('common:validation.codePattern', { field })
        )
    )
}

export function normalizedCodeInputSchema(
  field: string,
  min: number,
  max: number
) {
  return z
    .string()
    .trim()
    .min(min, i18n.t('common:validation.minLength', { field, min }))
    .max(max, i18n.t('common:validation.maxLength', { field, max }))
    .refine(
      (value) => /^[a-z0-9._-]+$/.test(value.toLowerCase()),
      i18n.t('common:validation.codePattern', { field })
    )
}

export function createUserNameField() {
  return requiredText(i18n.t('settings:users.form.nameLabel'), 100)
}

export function createUsernameInputField() {
  const field = i18n.t('settings:users.form.usernameLabel')
  return z
    .string()
    .trim()
    .min(3, i18n.t('common:validation.minLength', { field, min: 3 }))
    .max(50, i18n.t('common:validation.maxLength', { field, max: 50 }))
    .regex(/^[\w.]+$/, i18n.t('common:validation.usernamePattern'))
}

export function createUsernameField() {
  return createUsernameInputField().transform((value) => value.toLowerCase())
}

export function createOptionalEmailInputField() {
  const field = i18n.t('settings:users.form.emailLabel')
  return z
    .string()
    .trim()
    .max(150, i18n.t('common:validation.maxLength', { field, max: 150 }))
    .refine(
      (value) => value === '' || z.email().safeParse(value).success,
      i18n.t('common:validation.emailInvalid')
    )
}

export function createOptionalEmailField() {
  return createOptionalEmailInputField().transform((value) => value || null)
}

export function createOptionalPhoneInputField() {
  return optionalInputText(i18n.t('settings:users.form.phoneLabel'), 30)
}

export function createOptionalPhoneField() {
  return optionalText(i18n.t('settings:users.form.phoneLabel'), 30)
}

export function createOptionalAddressInputField() {
  return optionalInputText(i18n.t('settings:users.form.addressLabel'), 2000)
}

export function createOptionalAddressField() {
  return optionalText(i18n.t('settings:users.form.addressLabel'), 2000)
}

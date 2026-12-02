import { z } from 'zod'
import type { UpdateProfileRequest, User } from '@/types/api'
import {
  type Translate,
  createOptionalAddressField,
  createOptionalAddressInputField,
  createOptionalEmailField,
  createOptionalEmailInputField,
  createOptionalPhoneField,
  createOptionalPhoneInputField,
  createUserNameField,
  createUsernameField,
  createUsernameInputField,
} from './common'

export interface ProfileFormValues {
  name: string
  username: string
  email: string
  phone: string
  address: string
}

export interface PasswordFormValues {
  current_password: string
  password: string
  password_confirmation: string
}

export function createProfileFormSchema(t: Translate) {
  return z.object({
    name: createUserNameField(t),
    username: createUsernameInputField(t),
    email: createOptionalEmailInputField(t),
    phone: createOptionalPhoneInputField(t),
    address: createOptionalAddressInputField(t),
  })
}

const profilePayloadSchema = (t: Translate) =>
  z.object({
    name: createUserNameField(t),
    username: createUsernameField(t),
    email: createOptionalEmailField(t),
    phone: createOptionalPhoneField(t),
    address: createOptionalAddressField(t),
  })

export function createPasswordSchema(t: Translate) {
  const currentLabel = t('settings:profile.currentPasswordLabel')
  const newLabel = t('settings:profile.newPasswordLabel')
  const confirmLabel = t('settings:profile.confirmPasswordLabel')

  return z
    .object({
      current_password: z
        .string()
        .min(1, t('common:validation.required', { field: currentLabel }))
        .max(
          255,
          t('common:validation.maxLength', {
            field: currentLabel,
            max: 255,
          })
        ),
      password: z
        .string()
        .min(12, t('common:validation.minLength', { field: newLabel, min: 12 }))
        .max(
          255,
          t('common:validation.maxLength', { field: newLabel, max: 255 })
        ),
      password_confirmation: z
        .string()
        .min(1, t('common:validation.required', { field: confirmLabel }))
        .max(
          255,
          t('common:validation.maxLength', {
            field: confirmLabel,
            max: 255,
          })
        ),
    })
    .refine((data) => data.password === data.password_confirmation, {
      path: ['password_confirmation'],
      message: t('settings:profile.passwordMismatch'),
    })
}

export function toProfileFormValues(user?: User | null): ProfileFormValues {
  return {
    name: user?.name ?? '',
    username: user?.username ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    address: user?.address ?? '',
  }
}

export function toProfilePayload(
  values: ProfileFormValues,
  t: Translate
): UpdateProfileRequest {
  const payload = profilePayloadSchema(t).parse(values)
  return payload satisfies UpdateProfileRequest
}

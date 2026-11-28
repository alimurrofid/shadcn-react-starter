import { z } from 'zod'
import type { UpdateProfileRequest, User } from '@/types/api'
import { i18n } from '@/plugins/i18n/setup'
import {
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

export function createProfileFormSchema() {
  return z.object({
    name: createUserNameField(),
    username: createUsernameInputField(),
    email: createOptionalEmailInputField(),
    phone: createOptionalPhoneInputField(),
    address: createOptionalAddressInputField(),
  })
}

const profilePayloadSchema = () =>
  z.object({
    name: createUserNameField(),
    username: createUsernameField(),
    email: createOptionalEmailField(),
    phone: createOptionalPhoneField(),
    address: createOptionalAddressField(),
  })

export function createPasswordSchema() {
  const currentLabel = i18n.t('settings:profile.currentPasswordLabel')
  const newLabel = i18n.t('settings:profile.newPasswordLabel')
  const confirmLabel = i18n.t('settings:profile.confirmPasswordLabel')

  return z
    .object({
      current_password: z
        .string()
        .min(1, i18n.t('common:validation.required', { field: currentLabel }))
        .max(
          255,
          i18n.t('common:validation.maxLength', {
            field: currentLabel,
            max: 255,
          })
        ),
      password: z
        .string()
        .min(
          12,
          i18n.t('common:validation.minLength', { field: newLabel, min: 12 })
        )
        .max(
          255,
          i18n.t('common:validation.maxLength', { field: newLabel, max: 255 })
        ),
      password_confirmation: z
        .string()
        .min(1, i18n.t('common:validation.required', { field: confirmLabel })),
    })
    .refine((data) => data.password === data.password_confirmation, {
      path: ['password_confirmation'],
      message: i18n.t('settings:profile.passwordMismatch'),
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
  values: ProfileFormValues
): UpdateProfileRequest {
  return profilePayloadSchema().parse(values)
}

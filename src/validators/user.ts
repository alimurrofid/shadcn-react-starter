import { z } from 'zod'
import type { CreateUserRequest, UpdateUserRequest, User } from '@/types/api'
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

export interface UserFormValues {
  name: string
  username: string
  email: string
  phone: string
  address: string
  password: string
  is_active: boolean
}

export function createUserFormSchema(t: Translate, mode: 'create' | 'edit') {
  const passwordLabel = t('settings:users.form.passwordLabel')
  const passwordField =
    mode === 'create'
      ? z
          .string()
          .min(
            12,
            t('common:validation.minLength', {
              field: passwordLabel,
              min: 12,
            })
          )
          .max(
            255,
            t('common:validation.maxLength', {
              field: passwordLabel,
              max: 255,
            })
          )
      : z
          .string()
          .max(
            255,
            t('common:validation.maxLength', {
              field: passwordLabel,
              max: 255,
            })
          )
          .refine(
            (value) => value === '' || value.length >= 12,
            t('common:validation.minLength', {
              field: passwordLabel,
              min: 12,
            })
          )

  return z.object({
    name: createUserNameField(t),
    username: createUsernameInputField(t),
    email: createOptionalEmailInputField(t),
    phone: createOptionalPhoneInputField(t),
    address: createOptionalAddressInputField(t),
    password: passwordField,
    is_active: z.boolean(),
  })
}

function baseUserPayloadFields(t: Translate) {
  return {
    name: createUserNameField(t),
    username: createUsernameField(t),
    email: createOptionalEmailField(t),
    phone: createOptionalPhoneField(t),
    address: createOptionalAddressField(t),
    is_active: z.boolean(),
  }
}

function createUserPayloadSchema(t: Translate) {
  const passwordLabel = t('settings:users.form.passwordLabel')
  return z.object({
    ...baseUserPayloadFields(t),
    password: z
      .string()
      .min(
        12,
        t('common:validation.minLength', {
          field: passwordLabel,
          min: 12,
        })
      )
      .max(
        255,
        t('common:validation.maxLength', {
          field: passwordLabel,
          max: 255,
        })
      ),
  })
}

function updateUserPayloadSchema(t: Translate) {
  const passwordLabel = t('settings:users.form.passwordLabel')
  return z.object({
    ...baseUserPayloadFields(t),
    password: z
      .string()
      .max(
        255,
        t('common:validation.maxLength', {
          field: passwordLabel,
          max: 255,
        })
      )
      .optional()
      .refine(
        (value) => value === undefined || value === '' || value.length >= 12,
        t('common:validation.minLength', {
          field: passwordLabel,
          min: 12,
        })
      )
      .transform((value) => value || undefined),
  })
}

export function toUserFormValues(user?: User | null): UserFormValues {
  return {
    name: user?.name ?? '',
    username: user?.username ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    address: user?.address ?? '',
    password: '',
    is_active: user?.is_active ?? true,
  }
}

export function toCreateUserPayload(
  values: UserFormValues,
  t: Translate
): CreateUserRequest {
  const payload = createUserPayloadSchema(t).parse(values)
  return payload satisfies CreateUserRequest
}

export function toUpdateUserPayload(
  values: UserFormValues,
  t: Translate
): UpdateUserRequest {
  const payload = updateUserPayloadSchema(t).parse(values)
  // The edit schema intentionally omits an empty password; the generated
  // contract models it as an optional property.
  return payload as UpdateUserRequest
}

import { z } from 'zod'
import type { CreateUserRequest, UpdateUserRequest, User } from '@/types/api'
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

export interface UserFormValues {
  name: string
  username: string
  email: string
  phone: string
  address: string
  password: string
  is_active: boolean
}

export function createUserFormSchema(mode: 'create' | 'edit') {
  const passwordLabel = i18n.t('settings:users.form.passwordLabel')
  const passwordField =
    mode === 'create'
      ? z
          .string()
          .min(
            12,
            i18n.t('common:validation.minLength', {
              field: passwordLabel,
              min: 12,
            })
          )
          .max(
            255,
            i18n.t('common:validation.maxLength', {
              field: passwordLabel,
              max: 255,
            })
          )
      : z
          .string()
          .max(
            255,
            i18n.t('common:validation.maxLength', {
              field: passwordLabel,
              max: 255,
            })
          )
          .refine(
            (value) => value === '' || value.length >= 12,
            i18n.t('common:validation.minLength', {
              field: passwordLabel,
              min: 12,
            })
          )

  return z.object({
    name: createUserNameField(),
    username: createUsernameInputField(),
    email: createOptionalEmailInputField(),
    phone: createOptionalPhoneInputField(),
    address: createOptionalAddressInputField(),
    password: passwordField,
    is_active: z.boolean(),
  })
}

function createUserPayloadSchema(mode: 'create' | 'edit') {
  const baseFields = {
    name: createUserNameField(),
    username: createUsernameField(),
    email: createOptionalEmailField(),
    phone: createOptionalPhoneField(),
    address: createOptionalAddressField(),
    is_active: z.boolean(),
  }

  const passwordLabel = i18n.t('settings:users.form.passwordLabel')
  if (mode === 'create') {
    return z.object({
      ...baseFields,
      password: z
        .string()
        .min(
          12,
          i18n.t('common:validation.minLength', {
            field: passwordLabel,
            min: 12,
          })
        )
        .max(
          255,
          i18n.t('common:validation.maxLength', {
            field: passwordLabel,
            max: 255,
          })
        ),
    })
  }

  return z.object({
    ...baseFields,
    password: z
      .string()
      .max(
        255,
        i18n.t('common:validation.maxLength', {
          field: passwordLabel,
          max: 255,
        })
      )
      .optional()
      .refine(
        (value) => value === undefined || value === '' || value.length >= 12,
        i18n.t('common:validation.minLength', {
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

export function toCreateUserPayload(values: UserFormValues): CreateUserRequest {
  return createUserPayloadSchema('create').parse(values) as CreateUserRequest
}

export function toUpdateUserPayload(values: UserFormValues): UpdateUserRequest {
  return createUserPayloadSchema('edit').parse(values) as UpdateUserRequest
}

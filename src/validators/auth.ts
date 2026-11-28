import { z } from 'zod'
import type { TFunction } from 'i18next'

export function createSignInSchema(t: TFunction<'auth'>) {
  return z.object({
    username: z
      .string()
      .trim()
      .min(1, t('validation.usernameRequired'))
      .min(3, t('validation.usernameMin')),
    password: z
      .string()
      .min(1, t('validation.passwordRequired'))
      .min(6, t('validation.passwordMin')),
    remember: z.boolean(),
  })
}

export type SignInFormValues = z.infer<ReturnType<typeof createSignInSchema>>

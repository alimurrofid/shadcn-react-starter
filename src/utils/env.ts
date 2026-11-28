import { z } from 'zod'
import { type Env, EnvSchema } from '@/validators/env.validator'

/**
 * Safe values used when the environment is invalid, so the app can still boot
 * and surface `envError` instead of crashing in `constants/app-config.ts`.
 */
const FALLBACK_ENV: Env = {
  VITE_SERVER_API_URL: '',
  VITE_SERVER_API_PREFIX: '/api/v1',
  VITE_SERVER_API_TIMEOUT: 5000,
  VITE_USE_MOCK: false,
}

const result = EnvSchema.safeParse(import.meta.env)

export const envError = result.success ? null : result.error

if (envError) {
  // eslint-disable-next-line no-console
  console.error('❌ Invalid env')
  // eslint-disable-next-line no-console
  console.error(z.flattenError(envError))
}

export const env: Env = result.success ? result.data : FALLBACK_ENV

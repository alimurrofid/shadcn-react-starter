import { z } from 'zod'

const booleanFromEnv = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .default(false)
  .transform((value) => value === true || value === 'true')

export const EnvSchema = z
  .object({
    VITE_SERVER_API_URL: z.url(),
    VITE_SERVER_API_PREFIX: z.string().startsWith('/'),
    VITE_SERVER_API_TIMEOUT: z.coerce.number().int().positive().default(5000),
    VITE_USE_MOCK: booleanFromEnv,
  })
  .refine((env) => !(import.meta.env.PROD && env.VITE_USE_MOCK), {
    path: ['VITE_USE_MOCK'],
    message: 'VITE_USE_MOCK cannot be enabled in production builds.',
  })

export type Env = z.infer<typeof EnvSchema>

import { afterEach, describe, expect, it, vi } from 'vitest'
import { EnvSchema } from '@/validators/env.validator'

describe('EnvSchema validation', () => {
  describe('valid environment variables', () => {
    it('validates with all required fields', () => {
      const result = EnvSchema.safeParse({
        VITE_SERVER_API_URL: 'https://api.example.com',
        VITE_SERVER_API_PREFIX: '/v1',
      })

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.VITE_SERVER_API_URL).toBe('https://api.example.com')
        expect(result.data.VITE_SERVER_API_PREFIX).toBe('/v1')
        expect(result.data.VITE_SERVER_API_TIMEOUT).toBe(5000)
        expect(result.data.VITE_USE_MOCK).toBe(false)
      }
    })

    it('parses the mock flag from a string', () => {
      const result = EnvSchema.safeParse({
        VITE_SERVER_API_URL: 'https://api.example.com',
        VITE_SERVER_API_PREFIX: '/api/v1',
        VITE_USE_MOCK: 'true',
      })

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.VITE_USE_MOCK).toBe(true)
      }
    })

    it('coerces string timeout to number', () => {
      const result = EnvSchema.safeParse({
        VITE_SERVER_API_URL: 'https://api.example.com',
        VITE_SERVER_API_PREFIX: '/api',
        VITE_SERVER_API_TIMEOUT: '15000',
      })

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.VITE_SERVER_API_TIMEOUT).toBe(15000)
        expect(typeof result.data.VITE_SERVER_API_TIMEOUT).toBe('number')
      }
    })
  })

  describe('invalid environment variables', () => {
    it('fails when VITE_SERVER_API_URL is missing', () => {
      const result = EnvSchema.safeParse({
        VITE_SERVER_API_PREFIX: '/api',
      })

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.path).toContain('VITE_SERVER_API_URL')
      }
    })

    it('fails when VITE_SERVER_API_PREFIX does not start with /', () => {
      const result = EnvSchema.safeParse({
        VITE_SERVER_API_URL: 'https://api.example.com',
        VITE_SERVER_API_PREFIX: 'api/v1',
      })

      expect(result.success).toBe(false)
    })

    it('rejects relative URLs', () => {
      const result = EnvSchema.safeParse({
        VITE_SERVER_API_URL: '/api',
        VITE_SERVER_API_PREFIX: '/v1',
      })

      expect(result.success).toBe(false)
    })
  })
})

describe('env module', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('falls back to safe values instead of crashing when env is invalid', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubEnv('VITE_SERVER_API_URL', 'not-a-url')

    const { env, envError } = await import('@/utils/env')

    expect(envError).not.toBeNull()
    expect(env.VITE_SERVER_API_URL).toBe('')
    expect(env.VITE_SERVER_API_PREFIX).toBe('/api/v1')
    expect(env.VITE_SERVER_API_TIMEOUT).toBe(5000)
    expect(env.VITE_USE_MOCK).toBe(false)
  })

  it('uses the parsed values when env is valid', async () => {
    vi.stubEnv('VITE_SERVER_API_URL', 'https://api.example.com')
    vi.stubEnv('VITE_SERVER_API_PREFIX', '/v1')
    vi.stubEnv('VITE_SERVER_API_TIMEOUT', '9000')

    const { env, envError } = await import('@/utils/env')

    expect(envError).toBeNull()
    expect(env).toEqual({
      VITE_SERVER_API_URL: 'https://api.example.com',
      VITE_SERVER_API_PREFIX: '/v1',
      VITE_SERVER_API_TIMEOUT: 9000,
      VITE_USE_MOCK: false,
    })
  })
})

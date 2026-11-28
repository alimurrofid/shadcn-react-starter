import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/errors'
import { applyFormApiError } from './form-errors'

describe('applyFormApiError', () => {
  it('maps server field errors to form fields and supports fieldMap aliases', () => {
    const setError = vi.fn()
    const error = new ApiError({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      errors: {
        username: ['Username sudah digunakan.'],
        product_code: ['Kode produk wajib unik.'],
      },
    })

    const handled = applyFormApiError<{ username: string; code: string }>(
      error,
      setError,
      {
        fieldMap: { product_code: 'code' },
      }
    )

    expect(handled).toBe(true)
    expect(setError).toHaveBeenCalledWith('username', {
      type: 'server',
      message: 'Username sudah digunakan.',
    })
    expect(setError).toHaveBeenCalledWith('code', {
      type: 'server',
      message: 'Kode produk wajib unik.',
    })
  })

  it('returns false for non-ApiError or empty field errors', () => {
    const setError = vi.fn()

    expect(applyFormApiError(new Error('boom'), setError)).toBe(false)
    expect(
      applyFormApiError(
        new ApiError({
          status: 500,
          code: 'INTERNAL_ERROR',
          message: 'Server error',
        }),
        setError
      )
    ).toBe(false)
    expect(setError).not.toHaveBeenCalled()
  })
})

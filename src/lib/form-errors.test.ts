import type { UseFormReturn } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/errors'
import { applyFormApiError } from './form-errors'

function createForm<T extends Record<string, unknown>>(
  values: T,
  setError = vi.fn()
) {
  return {
    form: {
      getValues: () => values,
      setError,
    } as unknown as UseFormReturn<T>,
    setError,
  }
}

describe('applyFormApiError', () => {
  it('maps server field errors to form fields and supports fieldMap aliases', () => {
    const { form, setError } = createForm<{ username: string; code: string }>({
      username: '',
      code: '',
    })
    const error = new ApiError({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      errors: {
        username: ['Username is already taken.'],
        product_code: ['Product code must be unique.'],
      },
    })

    const handled = applyFormApiError(error, form, {
      fieldMap: { product_code: 'code' },
    })

    expect(handled).toBe(true)
    expect(setError).toHaveBeenCalledWith('username', {
      type: 'server',
      message: 'Username is already taken.',
    })
    expect(setError).toHaveBeenCalledWith('code', {
      type: 'server',
      message: 'Product code must be unique.',
    })
  })

  it('returns false for non-ApiError or empty field errors', () => {
    const { form, setError } = createForm({ username: '' })

    expect(applyFormApiError(new Error('boom'), form)).toBe(false)
    expect(
      applyFormApiError(
        new ApiError({
          status: 500,
          code: 'INTERNAL_ERROR',
          message: 'Server error',
        }),
        form
      )
    ).toBe(false)
    expect(setError).not.toHaveBeenCalled()
  })

  it('does not swallow errors for fields that are not present in the form', () => {
    const { form, setError } = createForm({ username: '' })
    const error = new ApiError({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      errors: {
        unknown_field: ['Unknown field error.'],
      },
    })

    expect(applyFormApiError(error, form)).toBe(false)
    expect(setError).not.toHaveBeenCalled()
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/errors'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { setAppLocale } from '@/plugins/i18n/setup'
import { handleServerError } from './handle-server-error'

const toastError = vi.hoisted(() => vi.fn())

vi.mock('sonner', () => ({
  toast: {
    error: toastError,
  },
}))

beforeEach(() => {
  vi.mocked(toastError).mockClear()
  setAppLocale(DEFAULT_LOCALE)
})

describe('handleServerError', () => {
  it('shows localized generic message when the error is not recognised', () => {
    handleServerError(new Error('network'))

    expect(toastError).toHaveBeenCalledWith(
      'Something went wrong. Please try again.'
    )
  })

  it('maps a known API error code to the localized message', () => {
    setAppLocale('en')
    const error = new ApiError({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
    })

    handleServerError(error)

    expect(toastError).toHaveBeenCalledWith(
      'Validation failed. Please review your input.'
    )
  })

  it('falls back to the localized internal error message for unknown API messages', () => {
    setAppLocale('en')
    const error = new ApiError({
      status: 500,
      message: '',
    })

    handleServerError(error)

    expect(toastError).toHaveBeenCalledWith(
      'An internal server error occurred.'
    )
  })
})

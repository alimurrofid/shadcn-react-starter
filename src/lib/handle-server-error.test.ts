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

  it('maps HTTP 413 to PAYLOAD_TOO_LARGE with localized message in en and id', () => {
    const error = new ApiError({
      status: 413,
      message: '',
    })

    expect(error.code).toBe('PAYLOAD_TOO_LARGE')

    setAppLocale('en')
    handleServerError(error)
    expect(toastError).toHaveBeenLastCalledWith('Request payload is too large.')

    setAppLocale('id')
    handleServerError(error)
    expect(toastError).toHaveBeenLastCalledWith(
      'Ukuran payload permintaan terlalu besar.'
    )
  })

  it('uses dedicated localized message for CSRF_INVALID in en and id', () => {
    const error = new ApiError({
      status: 403,
      code: 'CSRF_INVALID',
      message: 'Invalid CSRF token.',
    })

    setAppLocale('en')
    handleServerError(error)
    expect(toastError).toHaveBeenLastCalledWith(
      'Your security token is invalid or has expired. Please refresh the page and try again.'
    )

    setAppLocale('id')
    handleServerError(error)
    expect(toastError).toHaveBeenLastCalledWith(
      'Token keamanan tidak valid atau telah kedaluwarsa. Silakan muat ulang halaman dan coba lagi.'
    )
  })

  it('preserves backend message for CONFLICT and non-CSRF FORBIDDEN and falls back when empty', () => {
    setAppLocale('en')

    handleServerError(
      new ApiError({
        status: 409,
        code: 'CONFLICT',
        message: 'Role is still assigned to active users.',
      })
    )
    expect(toastError).toHaveBeenLastCalledWith(
      'Role is still assigned to active users.'
    )

    handleServerError(
      new ApiError({
        status: 403,
        code: 'FORBIDDEN',
        message: 'Cannot remove the last super-admin.',
      })
    )
    expect(toastError).toHaveBeenLastCalledWith(
      'Cannot remove the last super-admin.'
    )

    handleServerError(
      new ApiError({
        status: 409,
        code: 'CONFLICT',
        message: '   ',
      })
    )
    expect(toastError).toHaveBeenLastCalledWith(
      'Data conflict or resource is still in use.'
    )
  })
})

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

  it('maps a plain object with status 204 to the localized no-content message', () => {
    setAppLocale('en')
    handleServerError({ status: 204 })

    expect(toastError).toHaveBeenCalledWith('No content modified.')
  })

  it('uses the message from ApiError', () => {
    const error = new ApiError({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
    })

    handleServerError(error)

    expect(toastError).toHaveBeenCalledWith('Validation failed')
  })

  it('falls back to localized generic message when ApiError has an empty message', () => {
    setAppLocale('en')
    const error = new ApiError({
      status: 500,
      message: '',
    })

    handleServerError(error)

    expect(toastError).toHaveBeenCalledWith(
      'Something went wrong. Please try again.'
    )
  })
})

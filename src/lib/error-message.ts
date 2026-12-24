import type { ApiErrorCode } from '@/types/api'
import { FALLBACK_API_ERROR_MESSAGE, isApiError } from '@/api/errors'
import { i18n } from '@/plugins/i18n/setup'

const BACKEND_MESSAGE_CODES = new Set<ApiErrorCode>(['CONFLICT', 'FORBIDDEN'])

const API_ERROR_I18N_KEYS: Partial<Record<ApiErrorCode, string>> = {
  VALIDATION_ERROR: 'errors:api.validationFailed',
  UNAUTHENTICATED: 'errors:api.unauthenticated',
  TOKEN_EXPIRED: 'errors:api.unauthenticated',
  TOKEN_REVOKED: 'errors:api.unauthenticated',
  FORBIDDEN: 'errors:api.forbidden',
  CSRF_INVALID: 'errors:api.csrfInvalid',
  NOT_FOUND: 'errors:api.notFound',
  CONFLICT: 'errors:api.conflict',
  PAYLOAD_TOO_LARGE: 'errors:api.payloadTooLarge',
  RATE_LIMITED: 'errors:api.rateLimited',
  INTERNAL_ERROR: 'errors:api.internalError',
  SERVICE_UNAVAILABLE: 'errors:api.serviceUnavailable',
}

/**
 * Resolves a user-facing message for API failures using the error code so the
 * UI language stays consistent with the active i18n locale.
 * Preserves specific backend messages for `CONFLICT` and non-CSRF `FORBIDDEN`.
 */
export function getErrorMessage(
  error: unknown,
  fallback = i18n.t('errors:api.generic')
): string {
  if (isApiError(error)) {
    const code = error.code as ApiErrorCode
    const trimmedMessage = error.message.trim()
    if (
      BACKEND_MESSAGE_CODES.has(code) &&
      trimmedMessage &&
      trimmedMessage !== FALLBACK_API_ERROR_MESSAGE
    ) {
      return trimmedMessage
    }
    const key = API_ERROR_I18N_KEYS[code]
    if (key) return i18n.t(key as 'errors:api.generic')
    return trimmedMessage ? error.message : fallback
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message
  }

  return fallback
}

import type { ApiErrorCode } from '@/types/api'
import { isApiError } from '@/api/errors'
import { i18n } from '@/plugins/i18n/setup'

const API_ERROR_I18N_KEYS: Partial<Record<ApiErrorCode, string>> = {
  VALIDATION_ERROR: 'errors:api.validationFailed',
  UNAUTHENTICATED: 'errors:api.unauthenticated',
  TOKEN_EXPIRED: 'errors:api.unauthenticated',
  TOKEN_REVOKED: 'errors:api.unauthenticated',
  FORBIDDEN: 'errors:api.forbidden',
  CSRF_INVALID: 'errors:api.forbidden',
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
 */
export function getErrorMessage(
  error: unknown,
  fallback = i18n.t('errors:api.generic')
): string {
  if (isApiError(error)) {
    const key = API_ERROR_I18N_KEYS[error.code as ApiErrorCode]
    if (key) return i18n.t(key as 'errors:api.generic')
    return error.message.trim() ? error.message : fallback
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message
  }

  return fallback
}

import type { ErrorResponse } from '@/types/api'

type ApiFieldErrors = Record<string, string[]>

interface ApiErrorInit {
  status: number
  code?: string
  message: string
  errors?: ApiFieldErrors
  requestId?: string | null
}

const STATUS_CODE_FALLBACK: Record<number, string> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  422: 'VALIDATION_ERROR',
  429: 'RATE_LIMITED',
  500: 'INTERNAL_ERROR',
  503: 'SERVICE_UNAVAILABLE',
}

const FALLBACK_MESSAGE = 'Terjadi kesalahan pada server. Coba lagi.'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly errors: ApiFieldErrors
  readonly requestId: string | null

  constructor(init: ApiErrorInit) {
    super(init.message)
    this.name = 'ApiError'
    this.status = init.status
    this.code =
      init.code ?? STATUS_CODE_FALLBACK[init.status] ?? 'INTERNAL_ERROR'
    this.errors = init.errors ?? {}
    this.requestId = init.requestId ?? null
  }

  get isUnauthenticated(): boolean {
    return this.status === 401
  }

  get isForbidden(): boolean {
    return this.status === 403
  }

  get isRateLimited(): boolean {
    return this.status === 429
  }

  fieldError(field: string): string | undefined {
    return this.errors[field]?.[0]
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isErrorPayload(value: unknown): value is Partial<ErrorResponse> {
  return isRecord(value) && ('message' in value || 'code' in value)
}

function readRequestId(response: Response, payload: unknown): string | null {
  const fromHeader = response.headers.get('X-Request-ID')
  if (fromHeader) return fromHeader

  if (isErrorPayload(payload) && typeof payload.request_id === 'string') {
    return payload.request_id
  }

  return null
}

function createApiError(payload: unknown, response: Response): ApiError {
  const body = isErrorPayload(payload) ? payload : undefined
  const message =
    typeof body?.message === 'string' && body.message.trim()
      ? body.message
      : FALLBACK_MESSAGE

  return new ApiError({
    status: response.status,
    code: typeof body?.code === 'string' ? body.code : undefined,
    message,
    errors: body?.errors as ApiFieldErrors | undefined,
    requestId: readRequestId(response, payload),
  })
}

export async function createApiErrorFromResponse(
  response: Response
): Promise<ApiError> {
  let payload: unknown
  try {
    payload = await response.clone().json()
  } catch {
    payload = undefined
  }
  return createApiError(payload, response)
}

interface FetchResult<T> {
  data?: T
  error?: unknown
  response: Response
}

function hasError(result: FetchResult<unknown>): boolean {
  return result.error !== undefined || !result.response.ok
}

/**
 * Convert an openapi-fetch result into the success payload or throw a normalized `ApiError`.
 */
export function unwrap<T>(result: FetchResult<T>): T {
  if (hasError(result)) {
    throw createApiError(result.error, result.response)
  }
  return result.data as T
}

/**
 * Same as `unwrap`, for endpoints returning 204 No Content.
 */
export function unwrapVoid(result: FetchResult<unknown>): void {
  if (hasError(result)) {
    throw createApiError(result.error, result.response)
  }
}

export function getErrorMessage(
  error: unknown,
  fallback = FALLBACK_MESSAGE
): string {
  if (isApiError(error)) {
    return error.message.trim() ? error.message : fallback
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message
  }
  return fallback
}

export function isUnauthenticatedError(error: unknown): boolean {
  return isApiError(error) && error.status === 401
}

import createClient, { type Middleware } from 'openapi-fetch'
import type { AuthContext } from '@/types/api'
import { API_BASE_URL, API_TIMEOUT } from '@/constants/app-config'
import { createApiErrorFromResponse } from './errors'
import type { paths } from './schema'

const CSRF_COOKIE_NAME = 'csrf_token'
const CSRF_ENDPOINT = '/auth/csrf'
const CSRF_HEADER = 'X-CSRF-Token'
const REQUESTED_WITH_HEADER = 'X-Requested-With'
const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])
const REFRESH_EXCLUDED_PATHS = [
  '/auth/login',
  '/auth/refresh',
  '/auth/logout',
  '/auth/csrf',
]

interface ApiClientHandlers {
  onAuthContext?: (context: AuthContext) => void | Promise<void>
  onSessionExpired?: () => void | Promise<void>
  getLocale?: () => string
}

interface ApiClientOptions extends ApiClientHandlers {
  baseUrl?: string
  fetchImpl?: typeof fetch
}

interface MutationHeaderParams {
  header: {
    'X-Requested-With': 'XMLHttpRequest'
  }
}

let registeredHandlers: ApiClientHandlers = {}

/**
 * Register global auth lifecycle callbacks once during app bootstrap.
 * Avoids circular imports between the API client, auth store, and router.
 */
export function registerApiClientHandlers(handlers: ApiClientHandlers): void {
  registeredHandlers = handlers
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null

  const prefix = `${name}=`
  const cookie = document.cookie
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(prefix))

  if (!cookie) return null

  const value = cookie.slice(prefix.length)
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function isMutation(method: string): boolean {
  return MUTATION_METHODS.has(method.toUpperCase())
}

function isRefreshExcluded(url: string): boolean {
  try {
    const pathname = new URL(url).pathname
    return REFRESH_EXCLUDED_PATHS.some((path) => pathname.endsWith(path))
  } catch {
    return REFRESH_EXCLUDED_PATHS.some((path) => url.includes(path))
  }
}

function joinUrl(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/+$/, '')}${path.startsWith('/') ? path : `/${path}`}`
}

function timeoutSignal(): AbortSignal | undefined {
  return API_TIMEOUT > 0 ? AbortSignal.timeout(API_TIMEOUT) : undefined
}

function withRequestTimeout(request: Request): Request {
  if (API_TIMEOUT <= 0) return request

  const timeout = AbortSignal.timeout(API_TIMEOUT)
  const signal = request.signal
    ? AbortSignal.any([request.signal, timeout])
    : timeout

  return new Request(request, { signal })
}

/**
 * Header params required by the generated OpenAPI operations for mutations.
 * `X-CSRF-Token` is injected at runtime by `csrfMiddleware`.
 */
export function mutationHeaderParams(): MutationHeaderParams {
  return {
    header: {
      'X-Requested-With': 'XMLHttpRequest',
    },
  }
}

export function createApiClient(options: ApiClientOptions = {}) {
  const baseUrl = (options.baseUrl ?? API_BASE_URL).replace(/\/+$/, '')
  const fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis)
  const onAuthContext =
    options.onAuthContext ??
    ((context: AuthContext) => registeredHandlers.onAuthContext?.(context))
  const onSessionExpired =
    options.onSessionExpired ?? (() => registeredHandlers.onSessionExpired?.())

  let csrfRequest: Promise<string> | null = null
  let refreshRequest: Promise<void> | null = null
  let sessionExpiryRequest: Promise<void> | null = null

  async function requestCsrfToken(): Promise<string> {
    const response = await fetchImpl(
      new Request(joinUrl(baseUrl, CSRF_ENDPOINT), {
        method: 'GET',
        credentials: 'include',
        signal: timeoutSignal(),
        headers: {
          Accept: 'application/json',
          [REQUESTED_WITH_HEADER]: 'XMLHttpRequest',
        },
      })
    )

    if (!response.ok) throw await createApiErrorFromResponse(response)

    const payload = (await response.json()) as { data?: { token?: string } }
    const token = payload.data?.token ?? readCookie(CSRF_COOKIE_NAME)
    if (!token) {
      throw new Error('CSRF token is not available from the server.')
    }
    return token
  }

  /**
   * Single-flight CSRF bootstrap. The cookie is the only reusable source, so a deleted or expired
   * cookie (for example after logout) always triggers a fresh request.
   */
  async function ensureCsrfToken(force = false): Promise<string> {
    if (!force) {
      const token = readCookie(CSRF_COOKIE_NAME)
      if (token) return token
    }

    if (!csrfRequest) {
      csrfRequest = requestCsrfToken().finally(() => {
        csrfRequest = null
      })
    }
    return csrfRequest
  }

  async function sendWithCsrfRetry(request: Request): Promise<Response> {
    const retryBase = isMutation(request.method) ? request.clone() : null
    const response = await fetchImpl(withRequestTimeout(request))

    if ((response.status === 403 || response.status === 419) && retryBase) {
      const csrfError = await createApiErrorFromResponse(response)
      if (csrfError.code === 'CSRF_INVALID') {
        const token = await ensureCsrfToken(true)
        retryBase.headers.set(CSRF_HEADER, token)
        return fetchImpl(withRequestTimeout(retryBase))
      }
    }

    return response
  }

  async function performRefresh(): Promise<void> {
    const csrfToken = await ensureCsrfToken()
    const refreshRequestInit: RequestInit = {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        [REQUESTED_WITH_HEADER]: 'XMLHttpRequest',
        [CSRF_HEADER]: csrfToken,
      },
    }

    const response = await sendWithCsrfRetry(
      new Request(joinUrl(baseUrl, '/auth/refresh'), refreshRequestInit)
    )

    if (!response.ok) throw await createApiErrorFromResponse(response)

    const payload = (await response.json()) as { data: AuthContext }
    await onAuthContext(payload.data)
  }

  /**
   * Only one refresh call may run at a time; every caller awaits the same promise.
   */
  function refreshSession(): Promise<void> {
    if (!refreshRequest) {
      refreshRequest = performRefresh().finally(() => {
        refreshRequest = null
      })
    }
    return refreshRequest
  }

  /**
   * Coalesce concurrent failures from the same expiry event so the UI is reset and redirected once.
   */
  function notifySessionExpired(): Promise<void> {
    if (!sessionExpiryRequest) {
      sessionExpiryRequest = Promise.resolve(onSessionExpired()).finally(() => {
        sessionExpiryRequest = null
      })
    }
    return sessionExpiryRequest
  }

  async function resilientFetch(request: Request): Promise<Response> {
    const retryBase = isRefreshExcluded(request.url) ? null : request.clone()
    const response = await sendWithCsrfRetry(request)

    if (response.status !== 401 || !retryBase) return response

    try {
      await refreshSession()
    } catch {
      await notifySessionExpired()
      return response
    }

    // Retry the original request exactly once with a fresh timeout and latest CSRF token.
    if (isMutation(retryBase.method)) {
      const token = readCookie(CSRF_COOKIE_NAME)
      if (token) retryBase.headers.set(CSRF_HEADER, token)
    }

    return sendWithCsrfRetry(retryBase)
  }

  const csrfMiddleware: Middleware = {
    async onRequest({ request }) {
      request.headers.set(REQUESTED_WITH_HEADER, 'XMLHttpRequest')
      request.headers.set('Accept', 'application/json')

      const locale = registeredHandlers.getLocale?.()
      if (locale) request.headers.set('Accept-Language', locale)

      if (isMutation(request.method)) {
        const token = await ensureCsrfToken()
        request.headers.set(CSRF_HEADER, token)
      }

      return request
    },
  }

  const client = createClient<paths>({
    baseUrl,
    credentials: 'include',
    fetch: resilientFetch,
    headers: {
      Accept: 'application/json',
      [REQUESTED_WITH_HEADER]: 'XMLHttpRequest',
    },
  })

  client.use(csrfMiddleware)

  return client
}

export const api = createApiClient()

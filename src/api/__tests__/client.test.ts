import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthContext } from '@/types/api'
import { createApiClient, mutationHeaderParams } from '@/api/client'
import { ApiError, unwrap } from '@/api/errors'

const BASE_URL = 'https://api.test/api/v1'

const authContext: AuthContext = {
  user: {
    m_users_id: 1,
    name: 'Super Admin',
    username: 'superadmin',
    email: 'superadmin@example.com',
    phone: null,
    address: null,
    is_active: true,
    last_login_at: null,
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-20T00:00:00Z',
  },
  permissions: ['dashboard.view'],
  menus: [],
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function authEnvelope(): Response {
  return jsonResponse({ success: true, message: 'OK', data: authContext })
}

function requestPath(request: Request): string {
  return new URL(request.url).pathname
}

function setCookie(name: string, value: string): void {
  document.cookie = `${name}=${value}; path=/`
}

function clearCookies(): void {
  document.cookie.split(';').forEach((cookie) => {
    const name = cookie.split('=')[0]?.trim()
    if (name) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`
    }
  })
}

describe('api client', () => {
  beforeEach(() => {
    clearCookies()
  })

  it('omits X-CSRF-Token from mutationHeaderParams and relies on middleware at runtime', async () => {
    expect(mutationHeaderParams()).toEqual({
      header: {
        'X-Requested-With': 'XMLHttpRequest',
      },
    })

    setCookie('csrf_token', 'cookie-token')
    const fetchMock = vi.fn().mockResolvedValue(authEnvelope())
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })

    await client.POST('/auth/login', {
      body: { username: 'superadmin', password: 'password', remember: false },
      params: mutationHeaderParams(),
    })

    const request = fetchMock.mock.calls[0]?.[0] as Request
    expect(request.headers.get('X-CSRF-Token')).toBe('cookie-token')
    expect(request.headers.get('X-Requested-With')).toBe('XMLHttpRequest')
  })

  it('fetches a CSRF token when the cookie is missing and reuses it', async () => {
    const fetchMock = vi.fn().mockImplementation(async (request: Request) => {
      if (requestPath(request).endsWith('/auth/csrf')) {
        setCookie('csrf_token', 'server-token')
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            token: 'server-token',
            expires_at: '2026-11-21T00:00:00Z',
          },
        })
      }
      return authEnvelope()
    })
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })

    await client.POST('/auth/login', {
      body: { username: 'superadmin', password: 'password', remember: false },
      params: mutationHeaderParams(),
    })
    await client.POST('/auth/logout', { params: mutationHeaderParams() })

    const paths = fetchMock.mock.calls.map((call) =>
      requestPath(call[0] as Request)
    )
    expect(paths.filter((path) => path.endsWith('/auth/csrf'))).toHaveLength(1)

    const loginRequest = fetchMock.mock.calls[1]?.[0] as Request
    expect(loginRequest.headers.get('X-CSRF-Token')).toBe('server-token')
  })

  it.each([403, 419])(
    'retries a mutation once with a fresh CSRF token when the cookie is stale (%i)',
    async (csrfStatus) => {
      setCookie('csrf_token', 'stale-token')
      let csrfCalls = 0
      let loginCalls = 0

      const fetchMock = vi.fn().mockImplementation(async (request: Request) => {
        const path = requestPath(request)
        if (path.endsWith('/auth/csrf')) {
          csrfCalls += 1
          setCookie('csrf_token', 'fresh-token')
          return jsonResponse({
            success: true,
            message: 'OK',
            data: {
              token: 'fresh-token',
              expires_at: '2026-11-21T00:00:00Z',
            },
          })
        }
        if (path.endsWith('/auth/login')) {
          loginCalls += 1
          if (loginCalls === 1) {
            return jsonResponse(
              {
                success: false,
                message: 'CSRF token tidak valid.',
                code: 'CSRF_INVALID',
                request_id: 'csrf-1',
                timestamp: '2026-11-20T00:00:00Z',
              },
              csrfStatus
            )
          }
          return authEnvelope()
        }
        throw new Error(`Unexpected request: ${path}`)
      })

      const client = createApiClient({
        baseUrl: BASE_URL,
        fetchImpl: fetchMock as unknown as typeof fetch,
      })
      const result = await client.POST('/auth/login', {
        body: { username: 'superadmin', password: 'password', remember: false },
        params: mutationHeaderParams(),
      })

      expect(result.response.status).toBe(200)
      expect(loginCalls).toBe(2)
      expect(csrfCalls).toBe(1)

      const loginRequests = fetchMock.mock.calls
        .map((call) => call[0] as Request)
        .filter((request) => requestPath(request).endsWith('/auth/login'))
      expect(loginRequests[0]?.headers.get('X-CSRF-Token')).toBe('stale-token')
      expect(loginRequests[1]?.headers.get('X-CSRF-Token')).toBe('fresh-token')
    }
  )

  it('requests a fresh CSRF token after the cookie is removed on logout', async () => {
    let csrfCalls = 0

    const fetchMock = vi.fn().mockImplementation(async (request: Request) => {
      const path = requestPath(request)
      if (path.endsWith('/auth/csrf')) {
        csrfCalls += 1
        setCookie('csrf_token', `token-${csrfCalls}`)
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            token: `token-${csrfCalls}`,
            expires_at: '2026-11-21T00:00:00Z',
          },
        })
      }
      if (path.endsWith('/auth/logout')) {
        document.cookie =
          'csrf_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
        return new Response(null, { status: 204 })
      }
      return authEnvelope()
    })

    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })

    await client.POST('/auth/login', {
      body: { username: 'superadmin', password: 'password', remember: false },
      params: mutationHeaderParams(),
    })
    await client.POST('/auth/logout', { params: mutationHeaderParams() })
    await client.POST('/auth/login', {
      body: { username: 'superadmin', password: 'password', remember: false },
      params: mutationHeaderParams(),
    })

    expect(csrfCalls).toBe(2)

    const loginRequests = fetchMock.mock.calls
      .map((call) => call[0] as Request)
      .filter((request) => requestPath(request).endsWith('/auth/login'))
    expect(
      loginRequests[loginRequests.length - 1]?.headers.get('X-CSRF-Token')
    ).toBe('token-2')
  })

  it('refreshes once for concurrent 401 responses and retries each request once', async () => {
    setCookie('csrf_token', 'cookie-token')
    const onAuthContext = vi.fn()
    let dashboardCalls = 0
    let refreshCalls = 0

    const fetchMock = vi.fn().mockImplementation(async (request: Request) => {
      const path = requestPath(request)
      if (path.endsWith('/auth/refresh')) {
        refreshCalls += 1
        return authEnvelope()
      }
      if (path.endsWith('/dashboard/summary')) {
        dashboardCalls += 1
        if (dashboardCalls <= 2) {
          return jsonResponse(
            {
              success: false,
              message: 'Token expired',
              code: 'TOKEN_EXPIRED',
              request_id: 'r1',
              timestamp: '2026-11-20T00:00:00Z',
            },
            401
          )
        }
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            products: { total: 1, active: 1 },
            users: { total: 1, active: 1 },
            roles: { total: 1 },
            permissions: { total: 1 },
            menus: { total: 1 },
          },
        })
      }
      throw new Error(`Unexpected request: ${path}`)
    })

    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: fetchMock as unknown as typeof fetch,
      onAuthContext,
    })

    const [first, second] = await Promise.all([
      client.GET('/dashboard/summary'),
      client.GET('/dashboard/summary'),
    ])

    expect(first.response.status).toBe(200)
    expect(second.response.status).toBe(200)
    expect(refreshCalls).toBe(1)
    expect(dashboardCalls).toBe(4)
    expect(onAuthContext).toHaveBeenCalledTimes(1)
    expect(onAuthContext).toHaveBeenCalledWith(authContext)
  })

  it('coalesces session expiry and normalizes the original 401 when refresh fails', async () => {
    setCookie('csrf_token', 'cookie-token')
    const onSessionExpired = vi.fn()
    let refreshCalls = 0

    const fetchMock = vi.fn().mockImplementation(async (request: Request) => {
      const path = requestPath(request)
      if (path.endsWith('/auth/refresh')) {
        refreshCalls += 1
        return jsonResponse(
          {
            success: false,
            message: 'Session revoked',
            code: 'TOKEN_REVOKED',
            request_id: 'r2',
            timestamp: '2026-11-20T00:00:00Z',
          },
          401
        )
      }
      return jsonResponse(
        {
          success: false,
          message: 'Unauthenticated',
          code: 'UNAUTHENTICATED',
          request_id: 'r3',
          timestamp: '2026-11-20T00:00:00Z',
        },
        401
      )
    })

    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: fetchMock as unknown as typeof fetch,
      onSessionExpired,
    })

    const [first, second] = await Promise.all([
      client.GET('/dashboard/summary'),
      client.GET('/dashboard/summary'),
    ])

    expect(first.response.status).toBe(401)
    expect(second.response.status).toBe(401)
    expect(refreshCalls).toBe(1)
    expect(onSessionExpired).toHaveBeenCalledTimes(1)
  })

  it('serializes the product list query parameters through openapi-fetch', async () => {
    setCookie('csrf_token', 'cookie-token')
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        success: true,
        message: 'OK',
        data: [],
        meta: { current_page: 2, last_page: 3, per_page: 20, total: 50 },
      })
    )
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    const filters = '[{"id":"is_active","value":true}]'

    await client.GET('/products', {
      params: {
        query: {
          page: 2,
          per_page: 20,
          search: 'mie',
          sort: 'name',
          dir: 'asc',
          filters,
        },
      },
    })

    const request = fetchMock.mock.calls[0]?.[0] as Request
    const url = new URL(request.url)
    expect(url.pathname).toBe('/api/v1/products')
    expect(url.searchParams.get('page')).toBe('2')
    expect(url.searchParams.get('per_page')).toBe('20')
    expect(url.searchParams.get('search')).toBe('mie')
    expect(url.searchParams.get('sort')).toBe('name')
    expect(url.searchParams.get('dir')).toBe('asc')
    expect(url.searchParams.get('filters')).toBe(filters)
  })

  it('refreshes CSRF token when /auth/refresh returns 403 CSRF_INVALID and gives retried request a fresh signal', async () => {
    setCookie('csrf_token', 'stale-token')
    let refreshCalls = 0
    let csrfCalls = 0
    let summaryCalls = 0
    const signals: AbortSignal[] = []

    const fetchMock = vi.fn().mockImplementation(async (request: Request) => {
      const path = requestPath(request)
      if (path.endsWith('/auth/csrf')) {
        csrfCalls += 1
        setCookie('csrf_token', 'fresh-token')
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            token: 'fresh-token',
            expires_at: '2026-11-21T00:00:00Z',
          },
        })
      }
      if (path.endsWith('/auth/refresh')) {
        refreshCalls += 1
        if (refreshCalls === 1) {
          return jsonResponse(
            {
              success: false,
              message: 'CSRF invalid',
              code: 'CSRF_INVALID',
              request_id: 'c1',
              timestamp: '2026-11-20T00:00:00Z',
            },
            403
          )
        }
        return authEnvelope()
      }
      if (path.endsWith('/dashboard/summary')) {
        summaryCalls += 1
        signals.push(request.signal)
        if (summaryCalls === 1) {
          return jsonResponse(
            {
              success: false,
              message: 'Expired',
              code: 'TOKEN_EXPIRED',
              request_id: 'r1',
              timestamp: '2026-11-20T00:00:00Z',
            },
            401
          )
        }
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            products: { total: 1, active: 1 },
            users: { total: 1, active: 1 },
            roles: { total: 1 },
            permissions: { total: 1 },
            menus: { total: 1 },
          },
        })
      }
      throw new Error(`Unexpected request: ${path}`)
    })

    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    const result = await client.GET('/dashboard/summary')

    expect(result.response.status).toBe(200)
    expect(csrfCalls).toBe(1)
    expect(refreshCalls).toBe(2)
    expect(summaryCalls).toBe(2)
    expect(signals[0]).not.toBe(signals[1])
  })

  it('normalizes validation errors into ApiError', async () => {
    setCookie('csrf_token', 'cookie-token')
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          success: false,
          message: 'Validasi gagal.',
          code: 'VALIDATION_ERROR',
          errors: { name: ['Nama wajib diisi.'] },
          request_id: 'req-42',
          timestamp: '2026-11-20T00:00:00Z',
        },
        422
      )
    )

    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: fetchMock as unknown as typeof fetch,
    })
    const result = await client.GET('/dashboard/summary')

    let thrown: unknown
    try {
      unwrap(result)
    } catch (error) {
      thrown = error
    }

    expect(thrown).toBeInstanceOf(ApiError)
    expect(thrown).toMatchObject({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Validasi gagal.',
      errors: { name: ['Nama wajib diisi.'] },
      requestId: 'req-42',
    })
  })
})

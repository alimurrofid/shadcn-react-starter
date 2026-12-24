import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { handlers } from '../handlers'

const server = setupServer(...handlers)

describe('mock handlers', () => {
  beforeAll(() => server.listen())
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())

  it('serves auth context compatible with the app', async () => {
    const response = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'superadmin', password: 'password' }),
    })
    const body = (await response.json()) as {
      data: {
        user: { username: string }
        permissions: string[]
        menus: unknown[]
      }
    }

    expect(response.status).toBe(200)
    expect(body.data.user.username).toBe('superadmin')
    expect(body.data.permissions.length).toBeGreaterThan(0)
    expect(body.data.menus.length).toBeGreaterThan(0)
  })

  it('rejects invalid login credentials with the backend contract message', async () => {
    for (const body of [
      { username: 'superadmin', password: 'wrong' },
      { username: 'missing-user', password: 'password' },
    ]) {
      const response = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const payload = (await response.json()) as {
        code: string
        message: string
      }

      expect(response.status).toBe(401)
      expect(payload.code).toBe('UNAUTHENTICATED')
      expect(payload.message).toBe('Invalid username or password.')
    }
  })

  it('serves paginated products and the menu tree', async () => {
    const productsResponse = await fetch(
      'http://localhost:3000/api/products?page=1&per_page=10&sort=name&dir=asc'
    )
    const productsBody = (await productsResponse.json()) as {
      data: unknown[]
      meta: { per_page: number }
    }
    expect(productsResponse.status).toBe(200)
    expect(productsBody.data).toHaveLength(10)
    expect(productsBody.meta.per_page).toBe(10)

    const menusResponse = await fetch(
      'http://localhost:3000/api/menus/tree?include_inactive=true'
    )
    const menusBody = (await menusResponse.json()) as {
      data: Array<{ code: string }>
    }
    expect(menusResponse.status).toBe(200)
    expect(menusBody.data.map((menu) => menu.code)).toContain('dashboard')
  })

  it('filters mock rows with canonical from/to between filters', async () => {
    const allResponse = await fetch(
      'http://localhost:3000/api/products?page=1&per_page=100'
    )
    const allBody = (await allResponse.json()) as {
      meta: { total: number }
    }

    const filters = encodeURIComponent(
      JSON.stringify([
        {
          id: 'price',
          value: { operator: 'between', from: 2000, to: 5000 },
        },
      ])
    )
    const filteredResponse = await fetch(
      `http://localhost:3000/api/products?page=1&per_page=100&filters=${filters}`
    )
    const filteredBody = (await filteredResponse.json()) as {
      data: Array<{ price: number }>
      meta: { total: number }
    }

    expect(filteredResponse.status).toBe(200)
    expect(filteredBody.meta.total).toBeGreaterThan(0)
    expect(filteredBody.meta.total).toBeLessThan(allBody.meta.total)
    expect(
      filteredBody.data.every(
        (product) => product.price >= 2000 && product.price <= 5000
      )
    ).toBe(true)
  })

  it('grants admin products.view, sorts user-access by roles, and persists menu reorder', async () => {
    const loginRes = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'password' }),
    })
    const loginBody = (await loginRes.json()) as {
      data: { permissions: string[] }
    }
    expect(loginBody.data.permissions).toContain('products.view')

    const accessRes = await fetch(
      'http://localhost:3000/api/user-access?page=1&per_page=10&sort=roles&dir=desc'
    )
    expect(accessRes.status).toBe(200)
    const accessBody = (await accessRes.json()) as {
      data: Array<{ roles: Array<{ name: string }> }>
    }
    expect(accessBody.data[0]?.roles[0]?.name).toBe('User')

    const reorderRes = await fetch('http://localhost:3000/api/menus/reorder', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          { id: 4, sort_order: 1 },
          { id: 1, sort_order: 2 },
          { id: 3, sort_order: 3 },
        ],
      }),
    })
    expect(reorderRes.status).toBe(204)

    const menusRes = await fetch(
      'http://localhost:3000/api/menus/tree?include_inactive=true'
    )
    const menusBody = (await menusRes.json()) as {
      data: Array<{ code: string }>
    }
    expect(menusBody.data.map((menu) => menu.code)).toEqual([
      'settings',
      'dashboard',
      'products',
    ])
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Product } from '@/types/api'
import {
  bulkDeleteProducts,
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct,
} from '../products'

const api = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
  PATCH: vi.fn(),
  DELETE: vi.fn(),
}))

vi.mock('@/api/client', () => ({
  api,
  mutationHeaderParams: () => ({
    header: {
      'X-Requested-With': 'XMLHttpRequest',
    },
  }),
}))

const product: Product = {
  m_products_id: 1,
  code: 'SKU-001',
  name: 'Indomie Goreng',
  brand: 'Indofood',
  category: 'Instant Food',
  unit: 'pcs',
  description: null,
  price: 3500,
  stock: 100,
  is_active: true,
  created_at: '2026-11-20T00:00:00Z',
  updated_at: '2026-11-20T00:00:00Z',
}

function okResponse(): Response {
  return new Response('{}', { status: 200 })
}

describe('products service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('passes the documented server-side query contract to the list endpoint', async () => {
    api.GET.mockResolvedValue({
      data: {
        success: true,
        message: 'OK',
        data: [product],
        meta: { current_page: 2, last_page: 3, per_page: 20, total: 50 },
      },
      response: okResponse(),
    })

    const result = await listProducts({
      page: 2,
      per_page: 20,
      search: '  mie  ',
      sort: 'name',
      dir: 'asc',
      filters: [{ id: 'is_active', value: true }],
    })

    expect(api.GET).toHaveBeenCalledWith('/products', {
      params: {
        query: {
          page: 2,
          per_page: 20,
          search: 'mie',
          sort: 'name',
          dir: 'asc',
          filters: '[{"id":"is_active","value":true}]',
        },
      },
    })
    expect(result.data).toEqual([product])
    expect(result.meta.total).toBe(50)
  })

  it('omits empty optional query parameters', async () => {
    api.GET.mockResolvedValue({
      data: {
        success: true,
        message: 'OK',
        data: [],
        meta: { current_page: 1, last_page: 0, per_page: 10, total: 0 },
      },
      response: okResponse(),
    })

    await listProducts({ page: 1, per_page: 10 })

    expect(api.GET).toHaveBeenCalledWith('/products', {
      params: { query: { page: 1, per_page: 10 } },
    })
  })

  it('gets, creates, updates, deletes, and bulk deletes products', async () => {
    api.GET.mockResolvedValue({
      data: { success: true, message: 'OK', data: product },
      response: okResponse(),
    })
    api.POST.mockResolvedValueOnce({
      data: { success: true, message: 'OK', data: product },
      response: okResponse(),
    }).mockResolvedValueOnce({
      data: { success: true, message: 'OK', data: { deleted: 2 } },
      response: okResponse(),
    })
    api.PATCH.mockResolvedValue({
      data: { success: true, message: 'OK', data: product },
      response: okResponse(),
    })
    api.DELETE.mockResolvedValue({
      data: undefined,
      response: new Response(null, { status: 204 }),
    })

    await expect(getProduct(1)).resolves.toEqual(product)
    await expect(
      createProduct({
        code: 'SKU-001',
        name: 'Indomie Goreng',
        brand: 'Indofood',
        category: 'Instant Food',
        unit: 'pcs',
        price: 3500,
        stock: 100,
      })
    ).resolves.toEqual(product)
    await expect(
      updateProduct(1, { name: 'Indomie Goreng Jumbo' })
    ).resolves.toEqual(product)
    await expect(deleteProduct(1)).resolves.toBeUndefined()
    await expect(bulkDeleteProducts([1, 2])).resolves.toEqual({ deleted: 2 })

    expect(api.GET).toHaveBeenCalledWith('/products/{id}', {
      params: { path: { id: 1 } },
    })
    expect(api.POST).toHaveBeenNthCalledWith(1, '/products', {
      body: {
        code: 'SKU-001',
        name: 'Indomie Goreng',
        brand: 'Indofood',
        category: 'Instant Food',
        unit: 'pcs',
        price: 3500,
        stock: 100,
      },
      params: {
        header: {
          'X-Requested-With': 'XMLHttpRequest',
        },
      },
    })
    expect(api.POST).toHaveBeenNthCalledWith(2, '/products/bulk-delete', {
      body: { ids: [1, 2] },
      params: {
        header: {
          'X-Requested-With': 'XMLHttpRequest',
        },
      },
    })
    expect(api.PATCH).toHaveBeenCalledWith('/products/{id}', {
      body: { name: 'Indomie Goreng Jumbo' },
      params: {
        header: {
          'X-Requested-With': 'XMLHttpRequest',
        },
        path: { id: 1 },
      },
    })
    expect(api.DELETE).toHaveBeenCalledWith('/products/{id}', {
      params: {
        header: {
          'X-Requested-With': 'XMLHttpRequest',
        },
        path: { id: 1 },
      },
    })
  })
})

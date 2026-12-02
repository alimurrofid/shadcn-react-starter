import type {
  BulkDeleteResult,
  CreateProductRequest,
  DataTableQuery,
  PaginationMeta,
  Product,
  UpdateProductRequest,
} from '@/types/api'
import { api, mutationHeaderParams } from '@/api/client'
import { unwrap, unwrapVoid } from '@/api/errors'
import { buildDataTableQueryParams } from './query-params'

interface ProductListResult {
  data: Product[]
  meta: PaginationMeta
}

export async function listProducts(
  query: DataTableQuery,
  signal?: AbortSignal
): Promise<ProductListResult> {
  const result = await api.GET('/products', {
    params: { query: buildDataTableQueryParams(query) },
    signal,
  })
  const envelope = unwrap(result)

  return {
    data: envelope.data,
    meta: envelope.meta,
  }
}

export async function getProduct(
  id: number,
  signal?: AbortSignal
): Promise<Product> {
  const result = await api.GET('/products/{id}', {
    params: { path: { id } },
    signal,
  })
  return unwrap(result).data
}

export async function createProduct(
  payload: CreateProductRequest
): Promise<Product> {
  const result = await api.POST('/products', {
    body: payload,
    params: mutationHeaderParams(),
  })
  return unwrap(result).data
}

export async function updateProduct(
  id: number,
  payload: UpdateProductRequest
): Promise<Product> {
  const result = await api.PATCH('/products/{id}', {
    body: payload,
    params: {
      ...mutationHeaderParams(),
      path: { id },
    },
  })
  return unwrap(result).data
}

export async function deleteProduct(id: number): Promise<void> {
  const result = await api.DELETE('/products/{id}', {
    params: {
      ...mutationHeaderParams(),
      path: { id },
    },
  })
  unwrapVoid(result)
}

export async function bulkDeleteProducts(
  ids: number[]
): Promise<BulkDeleteResult> {
  const result = await api.POST('/products/bulk-delete', {
    body: { ids },
    params: mutationHeaderParams(),
  })
  return unwrap(result).data
}

import type { DataTableQuery, PageSize, PaginationMeta } from '@/types/api'

interface DataTableQueryParams {
  page?: number
  per_page?: PageSize
  search?: string
  sort?: string
  dir?: 'asc' | 'desc'
  filters?: string
}

/**
 * Shared list query serialization matching the OpenAPI DataTable query contract.
 */
export function buildDataTableQueryParams(
  query: DataTableQuery
): DataTableQueryParams {
  const params: DataTableQueryParams = {
    page: query.page,
    per_page: query.per_page,
  }

  if (query.search?.trim()) params.search = query.search.trim()
  if (query.sort) params.sort = query.sort
  if (query.dir) params.dir = query.dir
  if (query.filters?.length) params.filters = JSON.stringify(query.filters)

  return params
}

export async function fetchAllPages<T>(
  fetchPage: (page: number) => Promise<{ data: T[]; meta: PaginationMeta }>,
  maxPages = 5,
  signal?: AbortSignal
): Promise<T[]> {
  const items: T[] = []
  let page = 1
  let lastPage: number

  do {
    signal?.throwIfAborted()
    const result = await fetchPage(page)
    items.push(...result.data)
    lastPage = result.meta.last_page
    page += 1
  } while (page <= lastPage && page <= maxPages)

  if (lastPage > maxPages) {
    throw new Error(
      `Result set exceeds the ${maxPages}-page safety limit (${lastPage} pages, ${items.length} items loaded before stopping). Narrow the query or raise maxPages.`
    )
  }

  return items
}

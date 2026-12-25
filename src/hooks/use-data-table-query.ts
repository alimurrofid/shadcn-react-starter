import type { PageSize, TableFilter } from '@/types/api'
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '@/constants/app'

export interface ParsedDataTableQueryState {
  page: number
  perPage: PageSize
  search: string
  sort: string
  dir: 'asc' | 'desc'
  filters: TableFilter[]
}

export interface DataTableQueryDefaults {
  defaultSort?: string
  defaultDir?: 'asc' | 'desc'
  allowedSorts?: readonly string[]
  defaultPageSize?: PageSize
}

function isValidPageSize(value: number): value is PageSize {
  return (PAGE_SIZES as readonly number[]).includes(value)
}

export function parseDataTableQuery(
  raw: Record<string, unknown> | undefined | null,
  defaults: DataTableQueryDefaults = {}
): ParsedDataTableQueryState {
  const {
    defaultSort = '',
    defaultDir = 'asc',
    allowedSorts,
    defaultPageSize = DEFAULT_PAGE_SIZE,
  } = defaults

  const source = raw ?? {}

  const parsedPage = Number(source.page)
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1

  const parsedPerPage = Number(source.per_page)
  const perPage = isValidPageSize(parsedPerPage)
    ? parsedPerPage
    : defaultPageSize

  const search = typeof source.search === 'string' ? source.search : ''

  const candidateSort =
    typeof source.sort === 'string' ? source.sort.trim() : ''
  const sort = candidateSort
    ? allowedSorts
      ? allowedSorts.includes(candidateSort)
        ? candidateSort
        : defaultSort
      : candidateSort
    : defaultSort

  const dir: 'asc' | 'desc' =
    source.dir === 'desc' ? 'desc' : source.dir === 'asc' ? 'asc' : defaultDir

  let filters: TableFilter[] = []
  const rawFilters = source.filters
  if (typeof rawFilters === 'string' && rawFilters.trim()) {
    try {
      const parsed = JSON.parse(rawFilters) as unknown
      if (Array.isArray(parsed)) {
        filters = parsed.filter(
          (item): item is TableFilter =>
            typeof item === 'object' &&
            item !== null &&
            'id' in item &&
            typeof (item as { id: unknown }).id === 'string'
        )
      }
    } catch {
      filters = []
    }
  } else if (Array.isArray(rawFilters)) {
    filters = rawFilters as TableFilter[]
  }

  return {
    page,
    perPage,
    search,
    sort,
    dir,
    filters,
  }
}

export function serializeDataTableQuery(
  state: ParsedDataTableQueryState,
  defaults: DataTableQueryDefaults = {}
): Record<string, unknown> {
  const {
    defaultSort = '',
    defaultDir = 'asc',
    defaultPageSize = DEFAULT_PAGE_SIZE,
  } = defaults

  const query: Record<string, unknown> = {}

  if (state.page > 1) query.page = state.page
  if (state.perPage !== defaultPageSize) query.per_page = state.perPage
  if (state.search?.trim()) query.search = state.search.trim()
  if (state.sort && (state.sort !== defaultSort || state.dir !== defaultDir)) {
    query.sort = state.sort
    query.dir = state.dir
  }
  if (state.filters.length > 0) {
    query.filters = JSON.stringify(state.filters)
  }

  return query
}

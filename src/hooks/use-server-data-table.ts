import { useCallback, useMemo } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import type {
  ColumnFiltersState,
  PaginationState,
  SortingState,
  Updater,
} from '@tanstack/react-table'
import type { DataTableQuery, PageSize } from '@/types/api'
import {
  type DataTableColumnFilterType,
  columnFiltersToTableFilters,
  tableFiltersToColumnFilters,
} from '@/lib/table-filters'
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '@/constants/app'
import {
  type DataTableQueryDefaults,
  type ParsedDataTableQueryState,
  parseDataTableQuery,
  serializeDataTableQuery,
} from '@/hooks/use-data-table-query'

interface UseServerDataTableOptions extends DataTableQueryDefaults {
  columnTypes?: Record<string, DataTableColumnFilterType>
}

interface ServerTableControl<TValue> {
  value: TValue
  onChange: (updater: Updater<TValue>) => void
}

interface ServerPaginationControl {
  pageIndex: number
  pageSize: PageSize
  total: number
  onPageChange: (page: number) => void
  onPageSizeChange: (perPage: number) => void
}

export function createServerPagination(
  state: ParsedDataTableQueryState,
  total: number,
  onPageChange: (page: number) => void,
  onPageSizeChange: (perPage: number) => void
): ServerPaginationControl {
  return {
    pageIndex: Math.max(0, state.page - 1),
    pageSize: state.perPage,
    total,
    onPageChange,
    onPageSizeChange,
  }
}

export function useServerDataTable(options: UseServerDataTableOptions = {}) {
  const {
    defaultSort = '',
    defaultDir = 'asc',
    allowedSorts,
    defaultPageSize,
    columnTypes,
  } = options

  const navigate = useNavigate()
  const rawSearch = useSearch({ strict: false }) as Record<string, unknown>

  const queryDefaults = useMemo<DataTableQueryDefaults>(
    () => ({ defaultSort, defaultDir, allowedSorts, defaultPageSize }),
    [defaultSort, defaultDir, allowedSorts, defaultPageSize]
  )

  const state = useMemo(
    () => parseDataTableQuery(rawSearch, queryDefaults),
    [rawSearch, queryDefaults]
  )

  const updateState = useCallback(
    (patch: Partial<ParsedDataTableQueryState>) => {
      const nextState: ParsedDataTableQueryState = { ...state, ...patch }
      const serialized = serializeDataTableQuery(nextState, queryDefaults)
      void navigate({
        search: ((prev: Record<string, unknown>) => {
          const preserved = { ...prev }
          delete preserved.page
          delete preserved.per_page
          delete preserved.search
          delete preserved.sort
          delete preserved.dir
          delete preserved.filters
          return { ...preserved, ...serialized }
        }) as never,
        replace: true,
      })
    },
    [navigate, queryDefaults, state]
  )

  const query = useMemo<DataTableQuery>(
    () => ({
      page: state.page,
      per_page: state.perPage,
      search: state.search.trim() || undefined,
      sort: state.sort || undefined,
      dir: state.sort ? state.dir : undefined,
      filters: state.filters.length > 0 ? state.filters : undefined,
    }),
    [state]
  )

  const setPage = useCallback(
    (page: number) => {
      updateState({ page: Math.max(1, page) })
    },
    [updateState]
  )

  const setPageSize = useCallback(
    (perPage: number) => {
      const validPerPage = (PAGE_SIZES as readonly number[]).includes(perPage)
        ? (perPage as PageSize)
        : (defaultPageSize ?? DEFAULT_PAGE_SIZE)
      updateState({ page: 1, perPage: validPerPage })
    },
    [defaultPageSize, updateState]
  )

  const sortingState = useMemo<SortingState>(
    () => (state.sort ? [{ id: state.sort, desc: state.dir === 'desc' }] : []),
    [state.dir, state.sort]
  )

  const serverSorting = useMemo<ServerTableControl<SortingState>>(
    () => ({
      value: sortingState,
      onChange: (updater) => {
        const next =
          typeof updater === 'function' ? updater(sortingState) : updater
        const first = next[0]
        updateState({
          page: 1,
          sort: first?.id ?? '',
          dir: first?.desc ? 'desc' : 'asc',
        })
      },
    }),
    [sortingState, updateState]
  )

  const filteringState = useMemo<ColumnFiltersState>(
    () => tableFiltersToColumnFilters(state.filters, { columnTypes }),
    [columnTypes, state.filters]
  )

  const serverFiltering = useMemo<ServerTableControl<ColumnFiltersState>>(
    () => ({
      value: filteringState,
      onChange: (updater) => {
        const next =
          typeof updater === 'function' ? updater(filteringState) : updater
        updateState({
          page: 1,
          filters: columnFiltersToTableFilters(next, { columnTypes }),
        })
      },
    }),
    [columnTypes, filteringState, updateState]
  )

  const serverGlobalFilter = useMemo<ServerTableControl<string>>(
    () => ({
      value: state.search,
      onChange: (updater) => {
        const next =
          typeof updater === 'function' ? updater(state.search) : updater
        updateState({ page: 1, search: next })
      },
    }),
    [state.search, updateState]
  )

  const serverPagination = useMemo(
    () => ({
      onChange: (updater: Updater<PaginationState>) => {
        const current: PaginationState = {
          pageIndex: Math.max(0, state.page - 1),
          pageSize: state.perPage,
        }
        const next = typeof updater === 'function' ? updater(current) : updater
        if (next.pageSize !== state.perPage) {
          updateState({ page: 1, perPage: next.pageSize as PageSize })
        } else {
          updateState({ page: Math.max(1, next.pageIndex + 1) })
        }
      },
    }),
    [state.page, state.perPage, updateState]
  )

  return {
    state,
    query,
    setPage,
    setPageSize,
    serverPagination,
    serverSorting,
    serverFiltering,
    serverGlobalFilter,
  }
}

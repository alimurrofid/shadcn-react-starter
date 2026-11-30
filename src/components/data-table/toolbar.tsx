import {
  type ChangeEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { RowData } from '@tanstack/react-table'
import { X } from 'lucide-react'
import { isColumnFilterObject } from '@/lib/table-filters'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DataTableFacetedFilter } from './faceted-filter'
import {
  type DataTableFacetedFilterConfig,
  type DataTableInstance,
  useDataTableContext,
} from './table'
import { DataTableViewOptions } from './view-options'

interface DataTableToolbarProps<TData extends RowData> {
  table: DataTableInstance<TData>
  searchPlaceholder?: string
  searchKey?: string
  filters?: DataTableFacetedFilterConfig[]
  debounceMs?: number
  showViewOptions?: boolean
  children?: ReactNode
}

function readSearchValue(raw: unknown): string {
  if (isColumnFilterObject(raw)) return String(raw.value ?? '')
  if (raw !== undefined && raw !== null) return String(raw)
  return ''
}

export function DataTableToolbar<TData extends RowData>({
  table,
  searchPlaceholder,
  searchKey,
  filters = [],
  debounceMs = 300,
  showViewOptions = true,
  children,
}: DataTableToolbarProps<TData>) {
  const { t } = useTranslation('table')
  const dataTableContext = useDataTableContext()
  const isGlobal = !searchKey

  const targetColumn = searchKey ? table.getColumn(searchKey) : undefined
  const externalValue = readSearchValue(
    isGlobal ? table.store.state.globalFilter : targetColumn?.getFilterValue()
  )

  const [draft, setDraft] = useState<string | null>(null)
  const displayValue = draft ?? externalValue
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const applySearch = (nextValue: string) => {
    if (isGlobal) {
      table.setGlobalFilter(nextValue || undefined)
    } else if (targetColumn) {
      targetColumn.setFilterValue(nextValue || undefined)
    }
    setDraft(null)
  }

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.target.value
    setDraft(nextValue)
    if (timerRef.current) clearTimeout(timerRef.current)

    if (!nextValue.trim()) {
      applySearch('')
      return
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null
      applySearch(nextValue)
    }, debounceMs)
  }

  const isFiltered =
    table.store.state.columnFilters.length > 0 ||
    Boolean(table.store.state.globalFilter)

  const handleReset = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
    setDraft(null)
    if (dataTableContext) {
      dataTableContext.resetColumnFilters()
    } else {
      table.setColumnFilters([])
    }
    table.setGlobalFilter(undefined)
  }

  const placeholder = searchPlaceholder ?? t('toolbar.searchPlaceholder')

  return (
    <div className='flex flex-wrap items-center justify-between gap-2'>
      <div className='flex flex-1 flex-wrap items-center gap-2'>
        <Input
          value={displayValue}
          onChange={handleInputChange}
          placeholder={placeholder}
          aria-label={placeholder}
          className='h-8 w-44 lg:w-64'
        />

        {filters.map((filter) => {
          const column = table.getColumn(filter.column)
          if (!column) return null
          return (
            <DataTableFacetedFilter
              key={filter.column}
              column={column}
              title={filter.title}
              options={filter.options}
            />
          )
        })}

        {isFiltered && (
          <Button
            type='button'
            variant='ghost'
            size='sm'
            className='h-8 px-2 lg:px-3'
            onClick={handleReset}
          >
            {t('toolbar.resetFilters')}
            <X className='ml-1 size-4' />
          </Button>
        )}
      </div>

      <div className='flex items-center gap-2'>
        {showViewOptions && <DataTableViewOptions table={table} />}
        {children}
      </div>
    </div>
  )
}

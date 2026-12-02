import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { RowData } from '@tanstack/react-table'
import { RotateCcw, Settings2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  type DataTableColumn,
  type DataTableInstance,
  useDataTableContext,
} from './table'

interface DataTableViewOptionsProps<TData extends RowData> {
  table: DataTableInstance<TData>
}

function readStoredVisibility(key: string): Record<string, boolean> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, boolean>)
      : {}
  } catch {
    return {}
  }
}

function writeStoredVisibility(
  key: string,
  value: Record<string, boolean>
): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage errors
  }
}

function getStorageKey(): string {
  if (typeof window === 'undefined') return 'data-table-visibility:default'
  const routeKey = window.location.pathname.replace(/\/\d+(?=\/|$)/g, '/:id')
  return `data-table-visibility:${routeKey}`
}

function getColumnLabel<TData extends RowData>(
  column: DataTableColumn<TData, unknown>
): string {
  const metaLabel = column.columnDef.meta?.label
  if (metaLabel) return metaLabel
  if (
    typeof column.columnDef.header === 'string' &&
    column.columnDef.header.trim()
  ) {
    return column.columnDef.header.trim()
  }
  return column.id
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export function DataTableViewOptions<TData extends RowData>({
  table,
}: DataTableViewOptionsProps<TData>) {
  const { t } = useTranslation('table')
  const dataTableContext = useDataTableContext()
  const storageKey = getStorageKey()

  const [, setVersion] = useState(0)

  const columns = table
    .getAllColumns()
    .filter(
      (column) =>
        typeof column.accessorFn !== 'undefined' && column.getCanHide()
    )

  useEffect(() => {
    const stored = readStoredVisibility(storageKey)
    for (const column of columns) {
      const value = stored[column.id]
      if (typeof value === 'boolean' && column.getIsVisible() !== value) {
        column.toggleVisibility(value)
      }
    }
    // Synchronize stored visibility once on mount for the route key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey])

  const handleToggleColumn = (
    column: DataTableColumn<TData, unknown>,
    visible: boolean
  ) => {
    column.toggleVisibility(visible)
    const next = {
      ...readStoredVisibility(storageKey),
      [column.id]: visible,
    }
    writeStoredVisibility(storageKey, next)
    setVersion((v) => v + 1)
  }

  const handleResetAll = () => {
    for (const column of columns) {
      column.toggleVisibility(true)
      column.pin(false)
    }
    writeStoredVisibility(storageKey, {})
    table.resetColumnOrder()
    if (dataTableContext) {
      dataTableContext.resetColumnSizing()
    } else {
      table.resetColumnSizing()
    }
    setVersion((v) => v + 1)
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant='outline'
          size='sm'
          className='ml-auto hidden h-8 lg:flex'
        >
          <Settings2 className='mr-2 size-4' />
          {t('toolbar.columnsView')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-48'>
        <DropdownMenuLabel>{t('toolbar.toggleColumns')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {columns.map((column) => (
          <DropdownMenuCheckboxItem
            key={column.id}
            checked={column.getIsVisible()}
            onCheckedChange={(checked) =>
              handleToggleColumn(column, Boolean(checked))
            }
          >
            {getColumnLabel(column)}
          </DropdownMenuCheckboxItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleResetAll}>
          <RotateCcw className='mr-2 size-4' />
          {t('toolbar.resetColumns')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

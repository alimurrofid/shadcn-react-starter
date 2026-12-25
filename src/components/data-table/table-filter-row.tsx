import {
  type CSSProperties,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { RowData } from '@tanstack/react-table'
import { X } from 'lucide-react'
import type { FilterOperator } from '@/types/api'
import {
  type ColumnFilterValue,
  type DataTableColumnFilterType,
  isColumnFilterObject,
} from '@/lib/table-filters'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { TableHead, TableRow } from '@/components/ui/table'
import {
  type DataTableColumn,
  type DataTableInstance,
  isReorderableTableColumn,
} from './table'

interface OperatorDef {
  value: FilterOperator
  symbol: string
}

const TEXT_OPERATORS: OperatorDef[] = [
  { value: 'contains', symbol: '∋' },
  { value: 'startsWith', symbol: 'A.' },
  { value: 'endsWith', symbol: '.Z' },
  { value: 'equals', symbol: '=' },
  { value: 'notEquals', symbol: '≠' },
  { value: 'in', symbol: '∈' },
  { value: 'notIn', symbol: '∉' },
  { value: 'blank', symbol: '∅' },
  { value: 'notBlank', symbol: '≠∅' },
]

const NUMBER_OPERATORS: OperatorDef[] = [
  { value: 'equals', symbol: '=' },
  { value: 'notEquals', symbol: '≠' },
  { value: 'gt', symbol: '>' },
  { value: 'gte', symbol: '≥' },
  { value: 'lt', symbol: '<' },
  { value: 'lte', symbol: '≤' },
  { value: 'between', symbol: '↔' },
  { value: 'blank', symbol: '∅' },
  { value: 'notBlank', symbol: '≠∅' },
]

const BOOLEAN_OPERATORS: OperatorDef[] = [
  { value: 'equals', symbol: '=' },
  { value: 'notEquals', symbol: '≠' },
]

const ALL_OPERATORS = [
  ...TEXT_OPERATORS,
  ...NUMBER_OPERATORS,
  ...BOOLEAN_OPERATORS,
]

interface FilterDraft {
  value: string
  valueTo: string
  operator?: FilterOperator
}

export interface DataTableFilterRowHandle {
  resetColumnFilters: () => void
}

interface DataTableFilterRowProps<TData extends RowData> {
  table: DataTableInstance<TData>
  getCommonPinningStyles: (
    column: DataTableColumn<TData, unknown>
  ) => CSSProperties
  rowRef?: React.Ref<DataTableFilterRowHandle>
}

function getColumnType<TData extends RowData>(
  column: DataTableColumn<TData, unknown>,
  table: DataTableInstance<TData>
): DataTableColumnFilterType {
  const metaType = column.columnDef.meta?.filterType
  if (metaType === 'number' || metaType === 'text' || metaType === 'boolean') {
    return metaType
  }

  for (const row of table.getRowModel().rows) {
    const value = row.getValue(column.id)
    if (value !== null && value !== undefined && value !== '') {
      if (typeof value === 'number') return 'number'
      if (typeof value === 'boolean') return 'boolean'
      break
    }
  }
  return 'text'
}

function canFilterColumn<TData extends RowData>(
  column: DataTableColumn<TData, unknown>
): boolean {
  if (!isReorderableTableColumn(column.id)) return false
  if (column.getCanFilter() === false) return false
  if (column.columnDef.enableColumnFilter === false) return false
  return true
}

function getBooleanFilterState(raw: unknown): string {
  if (raw === undefined || raw === null || raw === '') return 'all'
  const unwrapped = Array.isArray(raw)
    ? raw[0]
    : isColumnFilterObject(raw)
      ? raw.value
      : raw
  if (typeof unwrapped === 'boolean') return unwrapped ? 'true' : 'false'
  if (unwrapped === 'true' || unwrapped === '1' || unwrapped === 1) {
    return 'true'
  }
  if (unwrapped === 'false' || unwrapped === '0' || unwrapped === 0) {
    return 'false'
  }
  return 'all'
}

function getFilterInputValue(raw: unknown): string {
  if (
    typeof raw === 'string' ||
    typeof raw === 'number' ||
    typeof raw === 'boolean'
  ) {
    return String(raw)
  }
  if (isColumnFilterObject(raw) && raw.value !== undefined) {
    return Array.isArray(raw.value) ? raw.value.join(', ') : String(raw.value)
  }
  return ''
}

function getFilterInputValueTo(raw: unknown): string {
  if (isColumnFilterObject(raw) && raw.valueTo !== undefined) {
    return String(raw.valueTo)
  }
  if (
    isColumnFilterObject(raw) &&
    raw.operator === 'between' &&
    Array.isArray(raw.value) &&
    raw.value.length > 1
  ) {
    return String(raw.value[1] ?? '')
  }
  return ''
}

export function DataTableFilterRow<TData extends RowData>({
  table,
  getCommonPinningStyles,
  rowRef,
}: DataTableFilterRowProps<TData>) {
  const { t } = useTranslation(['table', 'common'])
  const [drafts, setDrafts] = useState<Record<string, FilterDraft>>({})
  const timersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  const clearTimer = (columnId: string) => {
    const timer = timersRef.current.get(columnId)
    if (timer) clearTimeout(timer)
    timersRef.current.delete(columnId)
  }

  const clearAllTimers = () => {
    for (const timer of timersRef.current.values()) clearTimeout(timer)
    timersRef.current.clear()
  }

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      for (const timer of timers.values()) clearTimeout(timer)
      timers.clear()
    }
  }, [])

  useImperativeHandle(rowRef, () => ({
    resetColumnFilters: () => {
      clearAllTimers()
      setDrafts({})
      table.setColumnFilters([])
    },
  }))

  const deleteDraft = (columnId: string) => {
    setDrafts((prev) => {
      if (!(columnId in prev)) return prev
      const next = { ...prev }
      delete next[columnId]
      return next
    })
  }

  const getCurrentOperator = (
    column: DataTableColumn<TData, unknown>
  ): FilterOperator => {
    const current = column.getFilterValue() as ColumnFilterValue | undefined
    if (isColumnFilterObject(current) && current.operator) {
      return current.operator
    }
    const draftOperator = drafts[column.id]?.operator
    if (draftOperator) {
      return draftOperator
    }
    const type = getColumnType(column, table)
    return type === 'number' || type === 'boolean' ? 'equals' : 'contains'
  }

  const scheduleApply = (
    columnId: string,
    immediate: boolean,
    apply: () => void
  ) => {
    clearTimer(columnId)
    if (immediate) {
      apply()
      return
    }
    timersRef.current.set(
      columnId,
      setTimeout(() => {
        timersRef.current.delete(columnId)
        apply()
      }, 300)
    )
  }

  return (
    <>
      {table.getHeaderGroups().map((headerGroup) => (
        <TableRow
          key={`filters-${headerGroup.id}`}
          className='border-b bg-muted/20 hover:bg-muted/20'
        >
          {headerGroup.headers.map((header) => {
            const column = header.column
            const colType = getColumnType(column, table)
            const operator = getCurrentOperator(column)
            const operators =
              colType === 'number'
                ? NUMBER_OPERATORS
                : colType === 'boolean'
                  ? BOOLEAN_OPERATORS
                  : TEXT_OPERATORS
            const currentOpMeta = ALL_OPERATORS.find(
              (item) => item.value === operator
            )
            const rawFilter = column.getFilterValue()
            const draft = drafts[column.id]
            const valueText = draft?.value ?? getFilterInputValue(rawFilter)
            const valueToText =
              draft?.valueTo ?? getFilterInputValueTo(rawFilter)
            const boolState = getBooleanFilterState(rawFilter)
            const isActiveFilter =
              colType === 'boolean'
                ? boolState !== 'all'
                : operator === 'blank' ||
                  operator === 'notBlank' ||
                  valueText.length > 0 ||
                  valueToText.length > 0

            const meta = column.columnDef.meta
            return (
              <TableHead
                key={`filter-${header.id}`}
                data-col-id={column.id}
                style={getCommonPinningStyles(column)}
                className={cn(
                  'h-auto p-1.5 align-middle',
                  column.getIsPinned() && 'bg-background',
                  meta?.headerClass || meta?.className
                )}
              >
                {canFilterColumn(column) && (
                  <div className='relative flex w-full items-center'>
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type='button'
                          variant='outline'
                          size='icon'
                          className='h-7 w-7 shrink-0 rounded-r-none border-r-0 border-muted-foreground/30 bg-muted/40 px-0 font-mono text-xs text-foreground hover:bg-muted'
                          title={t(`table:operators.${operator}`)}
                          aria-label={t('table:filter.operatorLabel')}
                        >
                          <span className='font-bold'>
                            {currentOpMeta?.symbol ??
                              (colType === 'number' ? '=' : '∋')}
                          </span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align='start' className='w-48'>
                        {operators.map((op) => (
                          <DropdownMenuItem
                            key={op.value}
                            className={cn(
                              'flex cursor-pointer items-center justify-between text-xs',
                              operator === op.value &&
                                'font-semibold text-primary'
                            )}
                            onClick={() => {
                              clearTimer(column.id)
                              if (colType === 'boolean') {
                                if (boolState === 'all') {
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [column.id]: {
                                      value: valueText,
                                      valueTo: valueToText,
                                      operator: op.value,
                                    },
                                  }))
                                  return
                                }
                                column.setFilterValue({
                                  operator:
                                    op.value === 'notEquals'
                                      ? 'notEquals'
                                      : 'equals',
                                  value: boolState === 'true',
                                })
                                deleteDraft(column.id)
                                return
                              }
                              if (
                                op.value === 'blank' ||
                                op.value === 'notBlank'
                              ) {
                                deleteDraft(column.id)
                                column.setFilterValue({
                                  operator: op.value,
                                  value: '',
                                })
                              } else if (op.value === 'between') {
                                const hasValue =
                                  valueText.trim() !== '' ||
                                  valueToText.trim() !== ''
                                if (!hasValue) {
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [column.id]: {
                                      value: valueText,
                                      valueTo: valueToText,
                                      operator: 'between',
                                    },
                                  }))
                                  return
                                }
                                column.setFilterValue({
                                  operator: 'between',
                                  value: valueText,
                                  valueTo: valueToText,
                                })
                                deleteDraft(column.id)
                              } else if (valueText) {
                                column.setFilterValue({
                                  operator: op.value,
                                  value: valueText,
                                })
                                deleteDraft(column.id)
                              } else {
                                setDrafts((prev) => ({
                                  ...prev,
                                  [column.id]: {
                                    value: valueText,
                                    valueTo: valueToText,
                                    operator: op.value,
                                  },
                                }))
                              }
                            }}
                          >
                            <span>{t(`table:operators.${op.value}`)}</span>
                            <span className='font-mono text-xs font-semibold text-muted-foreground'>
                              {op.symbol}
                            </span>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>

                    {colType === 'boolean' ? (
                      <Select
                        value={boolState}
                        onValueChange={(nextValue) => {
                          clearTimer(column.id)
                          if (nextValue === 'all') {
                            deleteDraft(column.id)
                            column.setFilterValue(undefined)
                            return
                          }
                          const effectiveOperator = getCurrentOperator(column)
                          column.setFilterValue({
                            operator:
                              effectiveOperator === 'notEquals'
                                ? 'notEquals'
                                : 'equals',
                            value: nextValue === 'true',
                          })
                          deleteDraft(column.id)
                        }}
                      >
                        <SelectTrigger className='h-7! w-full rounded-l-none border-muted-foreground/30 bg-background px-2 py-0 text-xs font-normal shadow-none'>
                          <SelectValue placeholder={t('table:filter.all')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value='all'>
                            {t('table:filter.all')}
                          </SelectItem>
                          <SelectItem value='true'>
                            {t('common:status.active')}
                          </SelectItem>
                          <SelectItem value='false'>
                            {t('common:status.inactive')}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    ) : operator === 'blank' || operator === 'notBlank' ? (
                      <Input
                        disabled
                        value=''
                        placeholder={t(`table:operators.${operator}`)}
                        className='h-7 w-full rounded-l-none border-muted-foreground/30 bg-muted/40 px-2 pr-6 text-xs font-normal text-muted-foreground italic shadow-none select-none'
                      />
                    ) : operator === 'between' ? (
                      <div className='flex w-full items-center'>
                        <Input
                          type='number'
                          value={valueText}
                          aria-label={t('table:filter.minAriaLabel')}
                          placeholder={t('table:filter.minPlaceholder')}
                          className='h-7 w-full [appearance:textfield] rounded-none border-muted-foreground/30 bg-background px-1.5 text-xs font-normal shadow-none focus-visible:border-primary [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
                          onChange={(event) => {
                            const nextText = event.target.value
                            const nextDraft = {
                              value: nextText,
                              valueTo: valueToText,
                              operator: 'between' as const,
                            }
                            setDrafts((prev) => ({
                              ...prev,
                              [column.id]: nextDraft,
                            }))
                            scheduleApply(column.id, !nextText, () => {
                              column.setFilterValue({
                                operator: 'between',
                                value: nextDraft.value,
                                valueTo: nextDraft.valueTo,
                              })
                              deleteDraft(column.id)
                            })
                          }}
                        />
                        <span className='flex h-7 items-center border-y border-muted-foreground/30 bg-muted/30 px-1 text-[11px] text-muted-foreground select-none'>
                          -
                        </span>
                        <Input
                          type='number'
                          value={valueToText}
                          aria-label={t('table:filter.maxAriaLabel')}
                          placeholder={t('table:filter.maxPlaceholder')}
                          className='h-7 w-full [appearance:textfield] rounded-l-none border-muted-foreground/30 bg-background px-1.5 pr-6 text-xs font-normal shadow-none focus-visible:border-primary [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
                          onChange={(event) => {
                            const nextText = event.target.value
                            const nextDraft = {
                              value: valueText,
                              valueTo: nextText,
                              operator: 'between' as const,
                            }
                            setDrafts((prev) => ({
                              ...prev,
                              [column.id]: nextDraft,
                            }))
                            scheduleApply(column.id, !nextText, () => {
                              column.setFilterValue({
                                operator: 'between',
                                value: nextDraft.value,
                                valueTo: nextDraft.valueTo,
                              })
                              deleteDraft(column.id)
                            })
                          }}
                        />
                      </div>
                    ) : (
                      <Input
                        type={colType === 'number' ? 'number' : 'text'}
                        value={valueText}
                        aria-label={t('table:filter.valueAriaLabel')}
                        placeholder={
                          operator === 'in' || operator === 'notIn'
                            ? t('table:filter.listPlaceholder')
                            : colType === 'number'
                              ? '0'
                              : t('table:filter.valuePlaceholder')
                        }
                        className='h-7 w-full [appearance:textfield] rounded-l-none border-muted-foreground/30 bg-background px-2 pr-6 text-xs font-normal shadow-none focus-visible:border-primary [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
                        onChange={(event) => {
                          const nextText = event.target.value
                          setDrafts((prev) => ({
                            ...prev,
                            [column.id]: {
                              value: nextText,
                              valueTo: '',
                              operator,
                            },
                          }))
                          scheduleApply(column.id, !nextText, () => {
                            if (!nextText) {
                              column.setFilterValue(undefined)
                            } else {
                              column.setFilterValue({
                                operator,
                                value: nextText,
                              })
                            }
                            deleteDraft(column.id)
                          })
                        }}
                      />
                    )}

                    {isActiveFilter && (
                      <button
                        type='button'
                        className='absolute right-1.5 z-10 rounded-sm p-0.5 text-xs text-muted-foreground hover:text-foreground'
                        title={t('table:filter.clear')}
                        aria-label={t('table:filter.clear')}
                        onClick={() => {
                          clearTimer(column.id)
                          deleteDraft(column.id)
                          column.setFilterValue(undefined)
                        }}
                      >
                        <X className='size-3' />
                      </button>
                    )}
                  </div>
                )}
              </TableHead>
            )
          })}
        </TableRow>
      ))}
    </>
  )
}

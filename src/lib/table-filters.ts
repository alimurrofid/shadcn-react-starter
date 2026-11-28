import type { ColumnFiltersState } from '@tanstack/react-table'
import type { FilterOperator, TableFilter } from '@/types/api'

export type DataTableColumnFilterType = 'text' | 'number' | 'boolean'

export interface ColumnFilterValue {
  operator: FilterOperator
  value?: unknown
  valueTo?: unknown
}

const VALID_OPERATORS = new Set<FilterOperator>([
  'contains',
  'startsWith',
  'endsWith',
  'equals',
  'notEquals',
  'in',
  'notIn',
  'blank',
  'notBlank',
  'between',
  'gt',
  'gte',
  'lt',
  'lte',
])

export function isColumnFilterObject(
  value: unknown
): value is ColumnFilterValue {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    'operator' in value
  )
}

function normalizeOperator(
  raw: string | undefined,
  defaultOp: FilterOperator
): FilterOperator {
  if (!raw) return defaultOp
  if (raw === 'notEqual') return 'notEquals'
  return VALID_OPERATORS.has(raw as FilterOperator)
    ? (raw as FilterOperator)
    : defaultOp
}

function parseListValue(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw
  if (typeof raw !== 'string')
    return raw === undefined || raw === null ? [] : [raw]
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

function coerceScalarByType(
  raw: unknown,
  columnType: DataTableColumnFilterType
): unknown {
  if (columnType === 'boolean') {
    if (typeof raw === 'boolean') return raw
    if (raw === 'true' || raw === '1' || raw === 1) return true
    if (raw === 'false' || raw === '0' || raw === 0) return false
    return raw
  }

  if (columnType === 'number') {
    if (typeof raw === 'number') return raw
    const num = Number(raw)
    return Number.isFinite(num) && String(raw).trim() !== '' ? num : raw
  }

  return raw
}

export function columnFiltersToTableFilters(
  filters: ColumnFiltersState,
  options: { columnTypes?: Record<string, DataTableColumnFilterType> } = {}
): TableFilter[] {
  const columnTypes = options.columnTypes ?? {}
  const result: TableFilter[] = []

  for (const filter of filters) {
    const colType = columnTypes[filter.id] ?? 'text'
    const raw = filter.value

    if (raw === undefined || raw === null || raw === '') continue

    if (Array.isArray(raw)) {
      if (raw.length === 0) continue
      result.push({
        id: filter.id,
        value: raw.map((entry) => coerceScalarByType(entry, colType)),
      })
      continue
    }

    if (isColumnFilterObject(raw)) {
      const defaultOp =
        colType === 'boolean' || colType === 'number' ? 'equals' : 'contains'
      const operator = normalizeOperator(raw.operator, defaultOp)

      if (operator === 'blank' || operator === 'notBlank') {
        result.push({ id: filter.id, value: { operator } })
        continue
      }

      if (operator === 'between') {
        const min = raw.value
        const max = raw.valueTo
        if (
          min === undefined ||
          min === null ||
          min === '' ||
          max === undefined ||
          max === null ||
          max === ''
        ) {
          continue
        }
        result.push({
          id: filter.id,
          value: {
            operator: 'between',
            value: [
              coerceScalarByType(min, colType),
              coerceScalarByType(max, colType),
            ],
          },
        })
        continue
      }

      if (operator === 'in' || operator === 'notIn') {
        const list = parseListValue(raw.value)
        if (list.length === 0) continue
        result.push({
          id: filter.id,
          value: {
            operator,
            value: list.map((item) => coerceScalarByType(item, colType)),
          },
        })
        continue
      }

      if (
        raw.value === undefined ||
        raw.value === null ||
        String(raw.value).trim() === ''
      ) {
        continue
      }

      result.push({
        id: filter.id,
        value: {
          operator,
          value: coerceScalarByType(raw.value, colType),
        },
      })
      continue
    }

    result.push({
      id: filter.id,
      value: coerceScalarByType(raw, colType),
    })
  }

  return result
}

export function tableFiltersToColumnFilters(
  filters: TableFilter[],
  options: { columnTypes?: Record<string, DataTableColumnFilterType> } = {}
): ColumnFiltersState {
  const columnTypes = options.columnTypes ?? {}
  const result: ColumnFiltersState = []

  for (const filter of filters) {
    const colType = columnTypes[filter.id] ?? 'text'
    const raw = filter.value

    if (raw === undefined || raw === null) continue

    if (Array.isArray(raw)) {
      result.push({ id: filter.id, value: raw })
      continue
    }

    if (isColumnFilterObject(raw)) {
      const defaultOp =
        colType === 'boolean' || colType === 'number' ? 'equals' : 'contains'
      const operator = normalizeOperator(raw.operator, defaultOp)

      if (operator === 'between' && Array.isArray(raw.value)) {
        result.push({
          id: filter.id,
          value: {
            operator: 'between',
            value: raw.value[0] ?? '',
            valueTo: raw.value[1] ?? '',
          },
        })
        continue
      }

      if (
        (operator === 'in' || operator === 'notIn') &&
        Array.isArray(raw.value)
      ) {
        result.push({
          id: filter.id,
          value: {
            operator,
            value: raw.value.map(String).join(', '),
          },
        })
        continue
      }

      result.push({
        id: filter.id,
        value: { operator, value: raw.value },
      })
      continue
    }

    result.push({ id: filter.id, value: raw })
  }

  return result
}

function isBlank(value: unknown): boolean {
  return value === null || value === undefined || String(value).trim() === ''
}

export function operatorFilterFn(
  row: { getValue: (columnId: string) => unknown },
  columnId: string,
  filterValue: unknown
): boolean {
  if (filterValue === undefined || filterValue === null || filterValue === '') {
    return true
  }

  const rawCell = row.getValue(columnId)

  if (Array.isArray(filterValue)) {
    if (filterValue.length === 0) return true
    const cellText =
      rawCell === null || rawCell === undefined
        ? ''
        : String(rawCell).toLowerCase()
    return filterValue.some((entry) => String(entry).toLowerCase() === cellText)
  }

  let operator: FilterOperator = 'contains'
  let targetValue: unknown = filterValue
  let targetValueTo: unknown

  if (isColumnFilterObject(filterValue)) {
    operator = normalizeOperator(filterValue.operator, 'contains')
    targetValue = filterValue.value
    targetValueTo = filterValue.valueTo
  } else if (typeof rawCell === 'boolean' || typeof filterValue === 'boolean') {
    operator = 'equals'
  }

  if (operator === 'blank') return isBlank(rawCell)
  if (operator === 'notBlank') return !isBlank(rawCell)

  const text = rawCell === null || rawCell === undefined ? '' : String(rawCell)
  const lowerText = text.toLowerCase()

  if (operator === 'in' || operator === 'notIn') {
    const candidates = parseListValue(targetValue).map((item) =>
      String(item).toLowerCase()
    )
    if (candidates.length === 0) return true
    const matched = candidates.includes(lowerText)
    return operator === 'in' ? matched : !matched
  }

  if (operator === 'between') {
    const pair = Array.isArray(targetValue)
      ? targetValue
      : [targetValue, targetValueTo]
    if (pair[0] === undefined || pair[1] === undefined) return true
    const num = Number(rawCell)
    const min = Number(pair[0])
    const max = Number(pair[1])
    if (Number.isFinite(num) && Number.isFinite(min) && Number.isFinite(max)) {
      return num >= min && num <= max
    }
    return text >= String(pair[0]) && text <= String(pair[1])
  }

  const targetText =
    targetValue === undefined || targetValue === null ? '' : String(targetValue)
  if (targetText === '') return true
  const lowerTarget = targetText.toLowerCase()

  switch (operator) {
    case 'contains':
      return lowerText.includes(lowerTarget)
    case 'startsWith':
      return lowerText.startsWith(lowerTarget)
    case 'endsWith':
      return lowerText.endsWith(lowerTarget)
    case 'equals':
      return lowerText === lowerTarget
    case 'notEquals':
      return lowerText !== lowerTarget
    case 'gt':
      return Number(rawCell) > Number(targetText)
    case 'gte':
      return Number(rawCell) >= Number(targetText)
    case 'lt':
      return Number(rawCell) < Number(targetText)
    case 'lte':
      return Number(rawCell) <= Number(targetText)
    default:
      return true
  }
}

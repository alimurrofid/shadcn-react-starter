import type { ColumnFiltersState } from '@tanstack/react-table'
import type { FilterOperator, TableFilter } from '@/types/api'

export type DataTableColumnFilterType = 'text' | 'number' | 'boolean'

export interface ColumnFilterValue {
  operator: FilterOperator
  value?: unknown
  valueTo?: unknown
  from?: unknown
  to?: unknown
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
        const hasMin =
          min !== undefined && min !== null && String(min).trim() !== ''
        const hasMax =
          max !== undefined && max !== null && String(max).trim() !== ''
        if (!hasMin && !hasMax) continue

        if (hasMin && hasMax) {
          result.push({
            id: filter.id,
            value: {
              operator: 'between',
              from: coerceScalarByType(min, colType),
              to: coerceScalarByType(max, colType),
            },
          })
        } else if (hasMin) {
          result.push({
            id: filter.id,
            value: {
              operator: 'gte',
              value: coerceScalarByType(min, colType),
            },
          })
        } else {
          result.push({
            id: filter.id,
            value: {
              operator: 'lte',
              value: coerceScalarByType(max, colType),
            },
          })
        }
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

      if (operator === 'between') {
        const between = raw as {
          from?: unknown
          to?: unknown
          value?: unknown
          valueTo?: unknown
        }
        const hasFromTo = 'from' in raw || 'to' in raw
        const values = Array.isArray(between.value) ? between.value : []
        const from = hasFromTo
          ? between.from
          : values.length > 0
            ? values[0]
            : between.value
        const to = hasFromTo
          ? between.to
          : values.length > 0
            ? values[1]
            : between.valueTo

        result.push({
          id: filter.id,
          value: {
            operator: 'between',
            value: from ?? '',
            valueTo: to ?? '',
          },
        })
        continue
      }

      if (operator === 'blank' || operator === 'notBlank') {
        result.push({
          id: filter.id,
          value: { operator, value: raw.value ?? '' },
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
  return (
    value === null ||
    value === undefined ||
    String(value).trim() === '' ||
    (Array.isArray(value) && value.length === 0)
  )
}

function matchesBooleanLiteral(
  rawVal: boolean,
  candidate: string,
  substringMatch = false
): boolean {
  const normalized = candidate.trim().toLowerCase()
  if (!normalized) return false

  if (rawVal) {
    return (
      normalized === '1' ||
      normalized === 'true' ||
      normalized === 'aktif' ||
      normalized === 'active' ||
      (substringMatch &&
        (normalized.startsWith('aktif') || normalized.startsWith('active')))
    )
  }

  return (
    normalized === '0' ||
    normalized === 'false' ||
    normalized === 'nonaktif' ||
    normalized === 'inactive' ||
    (substringMatch &&
      (normalized.startsWith('nonaktif') || normalized.startsWith('inactive')))
  )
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
    if (rawCell === null || rawCell === undefined) return false
    const cellText = String(rawCell).toLowerCase()
    return filterValue.some((entry) => {
      const candidate = String(entry).toLowerCase()
      if (candidate === cellText) return true
      if (typeof rawCell === 'boolean') {
        return matchesBooleanLiteral(rawCell, candidate)
      }
      return false
    })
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

  if (operator === 'in' || operator === 'notIn') {
    const candidates = parseListValue(targetValue)
    if (candidates.length === 0) return true
    if (rawCell === null || rawCell === undefined) return operator === 'notIn'
    const lowerText = String(rawCell).toLowerCase()
    const matched = candidates.some((item) => {
      const candidate = String(item).toLowerCase()
      if (candidate === lowerText) return true
      if (typeof rawCell === 'boolean') {
        return matchesBooleanLiteral(rawCell, candidate)
      }
      return false
    })
    return operator === 'in' ? matched : !matched
  }

  if (operator === 'between') {
    const filterObj = isColumnFilterObject(filterValue) ? filterValue : null
    const hasFromTo =
      filterObj !== null && ('from' in filterObj || 'to' in filterObj)
    const pair = hasFromTo
      ? [filterObj.from, filterObj.to]
      : Array.isArray(targetValue)
        ? targetValue
        : [targetValue, targetValueTo]
    const hasBound = (bound: unknown) =>
      bound !== undefined && bound !== null && String(bound).trim() !== ''
    const hasMin = hasBound(pair[0])
    const hasMax = hasBound(pair[1])
    if (!hasMin && !hasMax) return true
    if (rawCell === null || rawCell === undefined) return false
    const text = String(rawCell)
    const num = Number(rawCell)
    const min = Number(pair[0])
    const max = Number(pair[1])
    const numericCell = text.trim() !== '' && Number.isFinite(num)
    if (
      numericCell &&
      (!hasMin || Number.isFinite(min)) &&
      (!hasMax || Number.isFinite(max))
    ) {
      if (hasMin && hasMax) return num >= min && num <= max
      if (hasMin) return num >= min
      return num <= max
    }
    if (hasMin && hasMax) {
      return text >= String(pair[0]) && text <= String(pair[1])
    }
    if (hasMin) return text >= String(pair[0])
    return text <= String(pair[1])
  }

  const targetText =
    targetValue === undefined || targetValue === null
      ? ''
      : String(targetValue).trim()
  if (targetText === '') return true
  if (rawCell === null || rawCell === undefined) return false

  if (typeof rawCell === 'boolean') {
    const matched = matchesBooleanLiteral(rawCell, targetText, true)
    return operator === 'notEquals' ? !matched : matched
  }

  const text = String(rawCell)
  const lowerText = text.toLowerCase()
  const lowerTarget = targetText.toLowerCase()
  const numCell = Number(rawCell)
  const numTarget = Number(targetText)
  const isBothNumeric =
    text.trim() !== '' && Number.isFinite(numCell) && Number.isFinite(numTarget)

  switch (operator) {
    case 'contains':
      return lowerText.includes(lowerTarget)
    case 'startsWith':
      return lowerText.startsWith(lowerTarget)
    case 'endsWith':
      return lowerText.endsWith(lowerTarget)
    case 'equals':
      return isBothNumeric ? numCell === numTarget : lowerText === lowerTarget
    case 'notEquals':
      return isBothNumeric ? numCell !== numTarget : lowerText !== lowerTarget
    case 'gt':
      return isBothNumeric
        ? numCell > numTarget
        : text.localeCompare(targetText) > 0
    case 'gte':
      return isBothNumeric
        ? numCell >= numTarget
        : text.localeCompare(targetText) >= 0
    case 'lt':
      return isBothNumeric
        ? numCell < numTarget
        : text.localeCompare(targetText) < 0
    case 'lte':
      return isBothNumeric
        ? numCell <= numTarget
        : text.localeCompare(targetText) <= 0
    default:
      return true
  }
}

export function smartGlobalFilterFn(
  row: { getValue: (columnId: string) => unknown },
  columnId: string,
  filterValue: unknown
): boolean {
  if (filterValue === undefined || filterValue === null || filterValue === '') {
    return true
  }
  const search = String(filterValue).trim().toLowerCase()
  if (!search) return true

  const rawVal = row.getValue(columnId)
  if (rawVal === null || rawVal === undefined) return false

  if (typeof rawVal === 'boolean') {
    return matchesBooleanLiteral(rawVal, search, true)
  }

  if (typeof rawVal === 'object') {
    if (Array.isArray(rawVal)) {
      return rawVal.some((item) => {
        if (typeof item === 'object' && item !== null) {
          return JSON.stringify(item).toLowerCase().includes(search)
        }
        return String(item).toLowerCase().includes(search)
      })
    }
    return JSON.stringify(rawVal).toLowerCase().includes(search)
  }

  return String(rawVal).toLowerCase().includes(search)
}

import { describe, expect, it } from 'vitest'
import {
  parseDataTableQuery,
  serializeDataTableQuery,
} from '@/hooks/use-data-table-query'
import {
  columnFiltersToTableFilters,
  operatorFilterFn,
  smartGlobalFilterFn,
  tableFiltersToColumnFilters,
} from '../table-filters'

describe('table-filters and data-table-query helpers', () => {
  it('evaluates all operatorFilterFn modes accurately', () => {
    const row = (value: unknown) => ({ getValue: () => value })

    expect(
      operatorFilterFn(row('Indomie Goreng'), 'name', {
        operator: 'contains',
        value: 'goren',
      })
    ).toBe(true)
    expect(
      operatorFilterFn(row('Indomie'), 'name', {
        operator: 'startsWith',
        value: 'indo',
      })
    ).toBe(true)
    expect(
      operatorFilterFn(row('Indomie'), 'name', {
        operator: 'endsWith',
        value: 'mie',
      })
    ).toBe(true)
    expect(
      operatorFilterFn(row('Admin'), 'role', {
        operator: 'equals',
        value: 'admin',
      })
    ).toBe(true)
    expect(
      operatorFilterFn(row('Admin'), 'role', {
        operator: 'notEquals',
        value: 'Staff',
      })
    ).toBe(true)
    expect(
      operatorFilterFn(row('Snack'), 'category', {
        operator: 'in',
        value: ['Snack', 'Beverages'],
      })
    ).toBe(true)
    expect(
      operatorFilterFn(row('Snack'), 'category', {
        operator: 'notIn',
        value: ['Beverages'],
      })
    ).toBe(true)
    expect(operatorFilterFn(row(''), 'note', { operator: 'blank' })).toBe(true)
    expect(operatorFilterFn(row([]), 'tags', { operator: 'blank' })).toBe(true)
    expect(operatorFilterFn(row('abc'), 'note', { operator: 'notBlank' })).toBe(
      true
    )
    expect(
      operatorFilterFn(row(100), 'price', {
        operator: 'equals',
        value: '100.0',
      })
    ).toBe(true)
    expect(
      operatorFilterFn(row(null), 'price', {
        operator: 'between',
        value: 100,
        valueTo: 600,
      })
    ).toBe(false)
    expect(
      operatorFilterFn(row(500), 'price', {
        operator: 'between',
        value: 100,
        valueTo: 600,
      })
    ).toBe(true)
    expect(
      operatorFilterFn(row(500), 'price', {
        operator: 'between',
        from: 100,
        to: 600,
      })
    ).toBe(true)
    expect(
      operatorFilterFn(row(500), 'price', {
        operator: 'between',
        value: [100, 600],
      })
    ).toBe(true)
    expect(
      operatorFilterFn(row('2026-06-15'), 'created_at', {
        operator: 'between',
        from: '2026-01-01',
        to: '2026-12-31',
      })
    ).toBe(true)
    expect(
      operatorFilterFn(row(''), 'price', {
        operator: 'equals',
        value: '0',
      })
    ).toBe(false)
    expect(
      operatorFilterFn(row('   '), 'price', {
        operator: 'between',
        from: 0,
        to: 10,
      })
    ).toBe(false)
    expect(
      operatorFilterFn(row(500), 'price', { operator: 'gt', value: '400' })
    ).toBe(true)
    expect(
      operatorFilterFn(row(500), 'price', { operator: 'gte', value: '500' })
    ).toBe(true)
    expect(
      operatorFilterFn(row(500), 'price', { operator: 'lt', value: '600' })
    ).toBe(true)
    expect(
      operatorFilterFn(row(500), 'price', { operator: 'lte', value: '500' })
    ).toBe(true)
  })

  it('matches boolean literals without matching inactive labels when searching for aktif', () => {
    const activeRow = { getValue: () => true }
    const inactiveRow = { getValue: () => false }

    expect(smartGlobalFilterFn(activeRow, 'is_active', 'aktif')).toBe(true)
    expect(smartGlobalFilterFn(inactiveRow, 'is_active', 'aktif')).toBe(false)
    expect(smartGlobalFilterFn(activeRow, 'is_active', 'active')).toBe(true)
    expect(smartGlobalFilterFn(inactiveRow, 'is_active', 'active')).toBe(false)
    expect(smartGlobalFilterFn(inactiveRow, 'is_active', 'nonaktif')).toBe(true)
    expect(smartGlobalFilterFn(activeRow, 'is_active', 'nonaktif')).toBe(false)
    expect(smartGlobalFilterFn(inactiveRow, 'is_active', 'inactive')).toBe(true)
    expect(smartGlobalFilterFn(activeRow, 'is_active', 'inactive')).toBe(false)

    expect(operatorFilterFn(activeRow, 'is_active', ['aktif'])).toBe(true)
    expect(operatorFilterFn(inactiveRow, 'is_active', ['aktif'])).toBe(false)
    expect(
      operatorFilterFn(inactiveRow, 'is_active', {
        operator: 'in',
        value: ['nonaktif'],
      })
    ).toBe(true)
    expect(
      operatorFilterFn(activeRow, 'is_active', {
        operator: 'notEquals',
        value: 'active',
      })
    ).toBe(false)
  })

  it('roundtrips ColumnFiltersState and TableFilter[] including between, numbers, and booleans', () => {
    const columnTypes = {
      price: 'number' as const,
      is_active: 'boolean' as const,
      name: 'text' as const,
    }

    const tableFilters = columnFiltersToTableFilters(
      [
        { id: 'name', value: { operator: 'startsWith', value: 'Indo' } },
        {
          id: 'price',
          value: { operator: 'between', value: '100', valueTo: '500' },
        },
        { id: 'is_active', value: { operator: 'equals', value: 'true' } },
      ],
      { columnTypes }
    )

    expect(tableFilters).toEqual([
      { id: 'name', value: { operator: 'startsWith', value: 'Indo' } },
      { id: 'price', value: { operator: 'between', from: 100, to: 500 } },
      { id: 'is_active', value: { operator: 'equals', value: true } },
    ])

    const backToColumns = tableFiltersToColumnFilters(tableFilters, {
      columnTypes,
    })
    expect(backToColumns).toEqual([
      { id: 'name', value: { operator: 'startsWith', value: 'Indo' } },
      { id: 'price', value: { operator: 'between', value: 100, valueTo: 500 } },
      { id: 'is_active', value: { operator: 'equals', value: true } },
    ])

    expect(
      columnFiltersToTableFilters(
        [
          {
            id: 'price',
            value: { operator: 'between', value: '100', valueTo: '' },
          },
          {
            id: 'price',
            value: { operator: 'between', value: '', valueTo: '500' },
          },
        ],
        { columnTypes }
      )
    ).toEqual([
      { id: 'price', value: { operator: 'gte', value: 100 } },
      { id: 'price', value: { operator: 'lte', value: 500 } },
    ])

    expect(
      tableFiltersToColumnFilters(
        [
          {
            id: 'price',
            value: { operator: 'between', value: [100, 500] },
          },
        ],
        { columnTypes }
      )
    ).toEqual([
      { id: 'price', value: { operator: 'between', value: 100, valueTo: 500 } },
    ])
  })

  it('parses and serializes URL query parameters cleanly with sort allowlist', () => {
    const defaults = {
      defaultSort: 'created_at',
      defaultDir: 'desc' as const,
      allowedSorts: ['created_at', 'name'] as const,
    }

    const parsed = parseDataTableQuery(
      {
        page: '3',
        per_page: '20',
        search: 'coffee',
        sort: 'forbidden_field',
        dir: 'asc',
        filters: JSON.stringify([{ id: 'name', value: 'coffee' }]),
      },
      defaults
    )

    expect(parsed.page).toBe(3)
    expect(parsed.perPage).toBe(20)
    expect(parsed.search).toBe('coffee')
    expect(parsed.sort).toBe('created_at')
    expect(parsed.dir).toBe('asc')
    expect(parsed.filters).toHaveLength(1)

    const serialized = serializeDataTableQuery(parsed, defaults)
    expect(serialized).toEqual({
      page: 3,
      per_page: 20,
      search: 'coffee',
      sort: 'created_at',
      dir: 'asc',
      filters: JSON.stringify([{ id: 'name', value: 'coffee' }]),
    })

    expect(() =>
      serializeDataTableQuery(
        { ...parsed, search: undefined as never },
        defaults
      )
    ).not.toThrow()
  })
})

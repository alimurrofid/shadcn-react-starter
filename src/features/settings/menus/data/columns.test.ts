import type { ReactElement } from 'react'
import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'
import type { FlatMenuItem } from '../hooks/use-menu-ordering'
import { createMenuColumns } from './columns'

const t = ((key: string) => key) as unknown as TFunction<['settings', 'common']>

describe('menu columns', () => {
  it('keeps is_active as a globally searchable boolean accessor', () => {
    const columns = createMenuColumns({
      t,
      canUpdate: true,
      canDelete: true,
      onView: () => {},
      onEdit: () => {},
      onDelete: () => {},
      onDragStart: () => {},
      onDragEnd: () => {},
    })

    const statusColumn = columns.find((column) => column.id === 'is_active')
    expect(statusColumn).toBeDefined()
    expect(
      statusColumn && 'accessorKey' in statusColumn
        ? statusColumn.accessorKey
        : undefined
    ).toBe('is_active')
    expect(statusColumn?.enableGlobalFilter).toBe(true)
  })

  it('indents nested menu names proportionally to depth level', () => {
    const columns = createMenuColumns({
      t,
      canUpdate: true,
      canDelete: true,
      onView: () => {},
      onEdit: () => {},
      onDelete: () => {},
      onDragStart: () => {},
      onDragEnd: () => {},
    })
    const nameColumn = columns.find((column) => column.id === 'name')
    expect(nameColumn && 'cell' in nameColumn).toBe(true)
    const cellFn =
      nameColumn &&
      'cell' in nameColumn &&
      typeof nameColumn.cell === 'function'
        ? nameColumn.cell
        : null
    expect(cellFn).not.toBeNull()

    const makeRow = (level: number): FlatMenuItem => ({
      m_menus_id: level + 1,
      code: `m${level}`,
      name: `Level ${level}`,
      url: `/m${level}`,
      icon: null,
      parent_id: level === 0 ? null : level,
      sort_order: 1,
      permission_id: 1,
      permission_code: 'dashboard.view',
      is_active: true,
      children: [],
      level,
    })

    const renderStyle = (level: number) => {
      const element = cellFn!({
        row: { original: makeRow(level) },
      } as never) as ReactElement<{ style?: { marginLeft?: string } }>
      return element.props.style?.marginLeft
    }

    expect(renderStyle(0)).toBeUndefined()
    expect(renderStyle(1)).toBe('1.5rem')
    expect(renderStyle(2)).toBe('3rem')
    expect(renderStyle(3)).toBe('4.5rem')
  })
})

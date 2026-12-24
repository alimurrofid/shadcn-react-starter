import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'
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
})

import { describe, expect, it } from 'vitest'
import { type FlatMenuItem, reorderFlatMenus } from './use-menu-ordering'

function makeItem(
  id: number,
  parent_id: number | null,
  level: number
): FlatMenuItem {
  return {
    m_menus_id: id,
    code: `menu-${id}`,
    name: `Menu ${id}`,
    url: level === 2 ? `/m/${id}` : null,
    icon: null,
    parent_id,
    sort_order: id,
    permission_id: 1,
    permission_code: 'dashboard.view',
    is_active: true,
    children: [],
    level,
  }
}

describe('reorderFlatMenus', () => {
  it('moves a 3-level root subtree down past another 3-level root subtree', () => {
    const a = makeItem(1, null, 0)
    const a1 = makeItem(11, 1, 1)
    const a1a = makeItem(111, 11, 2)
    const b = makeItem(2, null, 0)
    const b1 = makeItem(21, 2, 1)
    const b1a = makeItem(211, 21, 2)
    const rows = [a, a1, a1a, b, b1, b1a]

    const result = reorderFlatMenus(rows, a, b)
    expect(result?.map((item) => item.m_menus_id)).toEqual([
      2, 21, 211, 1, 11, 111,
    ])
  })

  it('moves a level-1 node together with its nested descendants', () => {
    const root = makeItem(1, null, 0)
    const g1 = makeItem(10, 1, 1)
    const g1c1 = makeItem(101, 10, 2)
    const g1c1a = makeItem(1011, 101, 3)
    const g2 = makeItem(20, 1, 1)
    const g2c1 = makeItem(201, 20, 2)
    const rows = [root, g1, g1c1, g1c1a, g2, g2c1]

    const down = reorderFlatMenus(rows, g1, g2)
    expect(down?.map((item) => item.m_menus_id)).toEqual([
      1, 20, 201, 10, 101, 1011,
    ])

    const up = reorderFlatMenus(rows, g2, g1)
    expect(up?.map((item) => item.m_menus_id)).toEqual([
      1, 20, 201, 10, 101, 1011,
    ])
  })

  it('rejects dragging across different parents or onto itself', () => {
    const a = makeItem(1, null, 0)
    const a1 = makeItem(11, 1, 1)
    const b = makeItem(2, null, 0)
    const rows = [a, a1, b]

    expect(reorderFlatMenus(rows, a1, b)).toBeNull()
    expect(reorderFlatMenus(rows, a, a)).toBeNull()
  })
})

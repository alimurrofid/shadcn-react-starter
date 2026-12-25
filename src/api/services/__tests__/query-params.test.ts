import { describe, expect, it, vi } from 'vitest'
import type { PaginationMeta } from '@/types/api'
import { fetchAllPages } from '../query-params'

function meta(currentPage: number, lastPage: number): PaginationMeta {
  return {
    current_page: currentPage,
    last_page: lastPage,
    per_page: 100,
    total: lastPage * 100,
  }
}

describe('fetchAllPages', () => {
  it('collects all pages when the result fits within maxPages', async () => {
    const fetchPage = vi.fn(async (page: number) => ({
      data: [{ id: page }],
      meta: meta(page, 3),
    }))

    await expect(fetchAllPages(fetchPage)).resolves.toEqual([
      { id: 1 },
      { id: 2 },
      { id: 3 },
    ])
    expect(fetchPage).toHaveBeenCalledTimes(3)
    expect(fetchPage).toHaveBeenNthCalledWith(1, 1)
    expect(fetchPage).toHaveBeenNthCalledWith(2, 2)
    expect(fetchPage).toHaveBeenNthCalledWith(3, 3)
  })

  it('throws a clear error when the result exceeds maxPages', async () => {
    const fetchPage = vi.fn(async (page: number) => ({
      data: [{ id: page }],
      meta: meta(page, 6),
    }))

    await expect(fetchAllPages(fetchPage, 5)).rejects.toThrow(
      /5-page safety limit.*6 pages.*5 items loaded/
    )
    expect(fetchPage).toHaveBeenCalledTimes(5)
  })
})

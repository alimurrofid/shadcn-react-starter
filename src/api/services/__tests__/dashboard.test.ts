import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DashboardSummary } from '@/types/api'
import { getDashboardSummary } from '../dashboard'

const api = vi.hoisted(() => ({
  GET: vi.fn(),
}))

vi.mock('@/api/client', () => ({
  api,
}))

const summary: DashboardSummary = {
  products: { total: 30, active: 22 },
  users: { total: 3, active: 3 },
  roles: { total: 3, active: 2 },
  permissions: { total: 25, active: 20 },
  menus: { total: 9, active: 7 },
}

describe('dashboard service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fetches dashboard summary', async () => {
    api.GET.mockResolvedValue({
      data: { success: true, message: 'OK', data: summary },
      response: new Response('{}', { status: 200 }),
    })

    await expect(getDashboardSummary()).resolves.toEqual(summary)
    expect(api.GET).toHaveBeenCalledWith('/dashboard/summary', {
      signal: undefined,
    })
  })
})

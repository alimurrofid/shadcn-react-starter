import type { DashboardSummary } from '@/types/api'
import { api } from '@/api/client'
import { unwrap } from '@/api/errors'

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const result = await api.GET('/dashboard/summary')
  return unwrap(result).data
}

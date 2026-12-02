import type { DashboardSummary } from '@/types/api'
import { api } from '@/api/client'
import { unwrap } from '@/api/errors'

export async function getDashboardSummary(
  signal?: AbortSignal
): Promise<DashboardSummary> {
  const result = await api.GET('/dashboard/summary', { signal })
  return unwrap(result).data
}

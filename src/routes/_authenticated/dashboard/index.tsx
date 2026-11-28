import { createFileRoute } from '@tanstack/react-router'
import { requirePermission } from '@/lib/route-guards'
import { Dashboard } from '@/features/dashboard'

export const Route = createFileRoute('/_authenticated/dashboard/')({
  beforeLoad: () => requirePermission('dashboard.view'),
  component: Dashboard,
})

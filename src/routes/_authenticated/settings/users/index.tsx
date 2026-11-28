import { createFileRoute } from '@tanstack/react-router'
import { dataTableSearchSchema } from '@/validators/common'
import { requirePermission } from '@/lib/route-guards'
import { UsersPage } from '@/features/settings/users'

export const Route = createFileRoute('/_authenticated/settings/users/')({
  validateSearch: dataTableSearchSchema,
  beforeLoad: () => requirePermission('settings.users.view'),
  component: UsersPage,
})

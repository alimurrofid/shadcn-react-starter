import { createFileRoute } from '@tanstack/react-router'
import { dataTableSearchSchema } from '@/validators/common'
import { requirePermission } from '@/lib/route-guards'
import { UserAccessPage } from '@/features/settings/user-access'

export const Route = createFileRoute('/_authenticated/settings/user-access')({
  validateSearch: dataTableSearchSchema,
  beforeLoad: () => requirePermission('settings.user-access.view'),
  component: UserAccessPage,
})

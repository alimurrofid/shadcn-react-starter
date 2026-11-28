import { createFileRoute } from '@tanstack/react-router'
import { dataTableSearchSchema } from '@/validators/common'
import { requirePermission } from '@/lib/route-guards'
import { PermissionsPage } from '@/features/settings/permissions'

export const Route = createFileRoute('/_authenticated/settings/permissions')({
  validateSearch: dataTableSearchSchema,
  beforeLoad: () => requirePermission('settings.permissions.view'),
  component: PermissionsPage,
})

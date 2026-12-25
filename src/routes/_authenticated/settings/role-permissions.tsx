import { createFileRoute } from '@tanstack/react-router'
import { dataTableSearchSchema } from '@/validators/common'
import { requirePermission } from '@/lib/route-guards'
import { RolePermissionsPage } from '@/features/settings/role-permissions'

export const Route = createFileRoute(
  '/_authenticated/settings/role-permissions'
)({
  validateSearch: dataTableSearchSchema,
  beforeLoad: () => requirePermission('settings.role-permissions.view'),
  component: RolePermissionsPage,
})

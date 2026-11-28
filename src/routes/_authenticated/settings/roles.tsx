import { createFileRoute } from '@tanstack/react-router'
import { dataTableSearchSchema } from '@/validators/common'
import { requirePermission } from '@/lib/route-guards'
import { RolesPage } from '@/features/settings/roles'

export const Route = createFileRoute('/_authenticated/settings/roles')({
  validateSearch: dataTableSearchSchema,
  beforeLoad: () => requirePermission('settings.roles.view'),
  component: RolesPage,
})

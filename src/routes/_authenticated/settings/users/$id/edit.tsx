import { createFileRoute } from '@tanstack/react-router'
import { requirePermission } from '@/lib/route-guards'
import { UserEditRoutePage } from '@/features/settings/users/edit'

export const Route = createFileRoute('/_authenticated/settings/users/$id/edit')(
  {
    beforeLoad: () => requirePermission('settings.users.update'),
    component: UserEditRoutePage,
  }
)

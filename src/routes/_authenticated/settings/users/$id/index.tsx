import { createFileRoute } from '@tanstack/react-router'
import { requirePermission } from '@/lib/route-guards'
import { UserDetailRoutePage } from '@/features/settings/users/detail'

export const Route = createFileRoute('/_authenticated/settings/users/$id/')({
  beforeLoad: () => requirePermission('settings.users.view'),
  component: UserDetailRoutePage,
})

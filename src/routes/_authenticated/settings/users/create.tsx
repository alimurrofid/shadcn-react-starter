import { createFileRoute } from '@tanstack/react-router'
import { requirePermission } from '@/lib/route-guards'
import { UserCreatePage } from '@/features/settings/users/create'

export const Route = createFileRoute('/_authenticated/settings/users/create')({
  beforeLoad: () => requirePermission('settings.users.create'),
  component: UserCreatePage,
})

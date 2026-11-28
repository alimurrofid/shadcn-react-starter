import { createFileRoute } from '@tanstack/react-router'
import { requirePermission } from '@/lib/route-guards'
import { MenusPage } from '@/features/settings/menus'

export const Route = createFileRoute('/_authenticated/settings/menus')({
  beforeLoad: () => requirePermission('settings.menus.view'),
  component: MenusPage,
})

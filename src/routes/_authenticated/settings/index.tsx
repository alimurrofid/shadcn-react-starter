import { createFileRoute } from '@tanstack/react-router'
import { SettingsIndexRedirect } from '@/features/settings'

export const Route = createFileRoute('/_authenticated/settings/')({
  component: SettingsIndexRedirect,
})

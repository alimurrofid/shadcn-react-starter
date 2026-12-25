import { createFileRoute, redirect } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import { resolveHomePath } from '@/lib/home-path'

export const Route = createFileRoute('/_authenticated/')({
  beforeLoad: () => {
    const target = resolveHomePath(useAuthStore.getState())
    throw redirect({ to: target as never, replace: true })
  },
})

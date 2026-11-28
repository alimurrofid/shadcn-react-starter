import { createFileRoute, redirect } from '@tanstack/react-router'
import { HOME_PATH } from '@/constants/app'

export const Route = createFileRoute('/_authenticated/')({
  beforeLoad: () => {
    throw redirect({ to: HOME_PATH, replace: true })
  },
})

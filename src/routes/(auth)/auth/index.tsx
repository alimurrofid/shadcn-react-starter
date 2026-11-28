import { createFileRoute, redirect } from '@tanstack/react-router'
import { LOGIN_PATH } from '@/constants/app'

export const Route = createFileRoute('/(auth)/auth/')({
  beforeLoad: () => {
    throw redirect({ to: LOGIN_PATH, replace: true })
  },
})

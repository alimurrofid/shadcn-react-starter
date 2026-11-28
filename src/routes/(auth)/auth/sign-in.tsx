import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { redirectIfAuthenticated } from '@/lib/route-guards'
import { SignIn } from '@/features/auth/sign-in'

const searchSchema = z.object({
  redirect: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/(auth)/auth/sign-in')({
  validateSearch: searchSchema,
  beforeLoad: async ({ search }) => {
    await redirectIfAuthenticated(search.redirect)
  },
  component: SignIn,
})

import { createFileRoute } from '@tanstack/react-router'
import { SessionExpiredError } from '@/features/errors/session-expired-error'

export const Route = createFileRoute('/(errors)/419')({
  component: SessionExpiredError,
})

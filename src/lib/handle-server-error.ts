import { toast } from 'sonner'
import { isApiError } from '@/api/errors'
import { i18n } from '@/plugins/i18n/setup'
import { getErrorMessage } from '@/lib/error-message'
import { reportError } from '@/lib/error-reporting'

export function handleServerError(error: unknown) {
  reportError(error, { source: 'api' })

  const fallback = i18n.t('common:toast.errorGeneric')
  if (isApiError(error)) {
    toast.error(getErrorMessage(error, fallback))
    return
  }

  toast.error(fallback)
}

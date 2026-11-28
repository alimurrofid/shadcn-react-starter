import { toast } from 'sonner'
import { getErrorMessage, isApiError } from '@/api/errors'
import { i18n } from '@/plugins/i18n/setup'

export function handleServerError(error: unknown) {
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.log(error)
  }

  if (
    error &&
    typeof error === 'object' &&
    'status' in error &&
    Number(error.status) === 204
  ) {
    toast.error(i18n.t('common:toast.noContent'))
    return
  }

  const fallback = i18n.t('common:toast.errorGeneric')
  if (isApiError(error)) {
    toast.error(getErrorMessage(error, fallback))
    return
  }

  toast.error(fallback)
}

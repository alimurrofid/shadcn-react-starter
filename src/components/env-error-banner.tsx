import { useTranslation } from 'react-i18next'
import { envError } from '@/utils/env'

export function EnvErrorBanner() {
  const { t } = useTranslation('common')

  if (!envError) return null

  return (
    <div
      role='alert'
      className='border-b border-destructive/40 bg-destructive/10 px-4 py-2 text-center text-sm text-destructive'
    >
      {t('toast.invalidEnv')}
    </div>
  )
}

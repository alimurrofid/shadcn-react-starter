import { useTranslation } from 'react-i18next'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { cn } from '@/lib/utils'
import { HOME_PATH, LOGIN_PATH } from '@/constants/app'
import { Button } from '@/components/ui/button'

type ErrorPageCode = '401' | '403' | '404' | '419' | '500' | '503'

interface ErrorPageProps {
  code: ErrorPageCode
  className?: string
  minimal?: boolean
}

export function ErrorPage({
  code,
  className,
  minimal = false,
}: ErrorPageProps) {
  const navigate = useNavigate()
  const { history } = useRouter()
  const { t } = useTranslation('errors')

  const handlePrimaryAction = () => {
    if (code === '401' || code === '419') {
      void navigate({ to: LOGIN_PATH, replace: true })
      return
    }
    if (code === '500' || code === '503') {
      window.location.reload()
      return
    }
    void navigate({ to: HOME_PATH })
  }

  const handleSecondaryAction = () => {
    if (code === '500') {
      void navigate({ to: HOME_PATH })
      return
    }
    history.go(-1)
  }

  return (
    <div className={cn('h-svh w-full', className)}>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center'>
        {!minimal && (
          <h1 className='text-[7rem] leading-tight font-bold tracking-tight'>
            {t(`pages.${code}.code`)}
          </h1>
        )}
        <span className='text-lg font-medium'>
          {t(`pages.${code}.subtitle`)}
        </span>
        <p className='max-w-md text-muted-foreground'>
          {t(`pages.${code}.description`)}
        </p>
        {!minimal && (
          <div className='mt-6 flex flex-wrap justify-center gap-4'>
            <Button variant='outline' onClick={handleSecondaryAction}>
              {t(`pages.${code}.secondaryAction`)}
            </Button>
            <Button onClick={handlePrimaryAction}>
              {t(`pages.${code}.primaryAction`)}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

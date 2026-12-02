import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { reportError } from '@/lib/error-reporting'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

interface RouteErrorProps {
  error: unknown
  reset?: () => void
  source?: string
}

/**
 * Route-level fallback used as TanStack Router `errorComponent`.
 * Keeps a feature crash from taking down the whole authenticated shell.
 */
export function RouteError({ error, reset, source }: RouteErrorProps) {
  const { t } = useTranslation(['errors', 'common'])

  useEffect(() => {
    reportError(error, { source: source ?? 'route' })
  }, [error, source])

  return (
    <div className='flex min-h-[50vh] items-center justify-center p-4'>
      <Card className='w-full max-w-md border-destructive/40'>
        <CardHeader>
          <CardTitle className='flex items-center gap-2 text-destructive'>
            <AlertTriangle className='size-5' />
            {t('errors:pages.500.title')}
          </CardTitle>
          <CardDescription>{t('errors:pages.500.description')}</CardDescription>
        </CardHeader>
        <CardContent className='flex gap-2'>
          {reset ? (
            <Button type='button' variant='outline' onClick={reset}>
              <RotateCcw className='mr-2 size-4' />
              {t('common:actions.retry')}
            </Button>
          ) : null}
          <Button type='button' onClick={() => window.location.reload()}>
            {t('errors:pages.500.primaryAction')}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

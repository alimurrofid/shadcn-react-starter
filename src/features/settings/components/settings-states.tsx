import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export function SettingsNoPermissionCard({ message }: { message: string }) {
  return (
    <Card>
      <CardContent className='flex flex-col items-center justify-center gap-2 py-12 text-center'>
        <AlertTriangle className='size-10 text-muted-foreground' />
        <p className='font-medium'>{message}</p>
      </CardContent>
    </Card>
  )
}

interface SettingsLoadErrorCardProps {
  title: string
  description: string
  isFetching?: boolean
  onRetry?: () => void
  extraAction?: ReactNode
}

export function SettingsLoadErrorCard({
  title,
  description,
  isFetching = false,
  onRetry,
  extraAction,
}: SettingsLoadErrorCardProps) {
  const { t } = useTranslation('common')

  return (
    <Card className='border-destructive/40'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2 text-destructive'>
          <AlertTriangle className='size-5' />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className='flex flex-wrap gap-2'>
        {onRetry && (
          <Button
            type='button'
            variant='outline'
            disabled={isFetching}
            onClick={onRetry}
          >
            <RefreshCw
              className={`mr-2 size-4 ${isFetching ? 'animate-spin' : ''}`}
            />
            {t('actions.retry')}
          </Button>
        )}
        {extraAction}
      </CardContent>
    </Card>
  )
}

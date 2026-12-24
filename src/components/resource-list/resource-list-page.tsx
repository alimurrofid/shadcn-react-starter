import type { ReactNode } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Main } from '@/components/layout/main'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { BasicPage } from '@/components/global-layout/basic-page'

export interface ResourceListPageProps {
  title: string
  description: string
  actions?: ReactNode
  canView: boolean
  noPermissionMessage: string
  isError: boolean
  hasData: boolean
  errorTitle: string
  errorDescription: string
  retryLabel: string
  isFetching: boolean
  onRetry: () => void
  children: ReactNode
  dialogs?: ReactNode
}

/**
 * Shared layout and state handling for paginated resource pages.
 * Keeps permission/error branches consistent across product and settings modules.
 */
export function ResourceListPage({
  title,
  description,
  actions,
  canView,
  noPermissionMessage,
  isError,
  hasData,
  errorTitle,
  errorDescription,
  retryLabel,
  isFetching,
  onRetry,
  children,
  dialogs,
}: ResourceListPageProps) {
  return (
    <Main>
      <BasicPage title={title} description={description} actions={actions}>
        {!canView ? (
          <ResourceStateCard
            icon={<AlertTriangle className='size-10 text-muted-foreground' />}
            title={noPermissionMessage}
          />
        ) : isError && !hasData ? (
          <ResourceStateCard
            destructive
            icon={<AlertTriangle className='size-5' />}
            title={errorTitle}
            description={errorDescription}
            action={
              <Button
                type='button'
                variant='outline'
                disabled={isFetching}
                onClick={onRetry}
              >
                <RefreshCw
                  className={`mr-2 size-4 ${isFetching ? 'animate-spin' : ''}`}
                />
                {retryLabel}
              </Button>
            }
          />
        ) : (
          <>
            {isError && hasData && (
              <Alert variant='destructive' className='mb-4'>
                <AlertTriangle className='size-4' />
                <AlertTitle>{errorTitle}</AlertTitle>
                <AlertDescription className='flex flex-wrap items-center justify-between gap-3'>
                  <span>{errorDescription}</span>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    disabled={isFetching}
                    onClick={onRetry}
                  >
                    <RefreshCw
                      className={`mr-2 size-3.5 ${isFetching ? 'animate-spin' : ''}`}
                    />
                    {retryLabel}
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            {children}
          </>
        )}
        {dialogs}
      </BasicPage>
    </Main>
  )
}

interface ResourceStateCardProps {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
  destructive?: boolean
}

function ResourceStateCard({
  icon,
  title,
  description,
  action,
  destructive = false,
}: ResourceStateCardProps) {
  return (
    <Card className={destructive ? 'border-destructive/40' : undefined}>
      <CardHeader
        className={destructive ? undefined : 'items-center text-center'}
      >
        <CardTitle
          className={
            destructive
              ? 'flex items-center gap-2 text-destructive'
              : 'font-medium'
          }
        >
          {icon}
          {title}
        </CardTitle>
        {description ? (
          <CardDescription className={destructive ? undefined : 'text-center'}>
            {description}
          </CardDescription>
        ) : null}
      </CardHeader>
      {action ? <CardContent>{action}</CardContent> : null}
    </Card>
  )
}

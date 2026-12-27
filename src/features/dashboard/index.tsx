import { lazy, Suspense, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  BarChart3,
  FolderOpen,
  KeyRound,
  ListTree,
  Package,
  RefreshCw,
  Shield,
  Users,
} from 'lucide-react'
import { queryKeys } from '@/api/query-keys'
import { getDashboardSummary } from '@/api/services/dashboard'
import { useAuthStore } from '@/stores/auth-store'
import { getErrorMessage } from '@/lib/error-message'
import { formatNumber, formatPercent } from '@/lib/formatters'
import { Main } from '@/components/layout/main'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { ChartConfig } from '@/components/ui/chart'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { BasicPage } from '@/components/global-layout/basic-page'

const DashboardChart = lazy(() => import('./components/dashboard-chart'))

export function Dashboard() {
  const { t } = useTranslation(['dashboard', 'errors', 'common'])
  const canView = useAuthStore((state) => state.hasPermission('dashboard.view'))

  const {
    data: summary,
    error,
    isError,
    isFetching,
    isPending,
    refetch,
  } = useQuery({
    queryKey: queryKeys.dashboard.summary,
    queryFn: ({ signal }) => getDashboardSummary(signal),
    enabled: canView,
  })

  const chartConfig = useMemo<ChartConfig>(
    () => ({
      total: {
        label: t('dashboard:chart.totalLabel'),
        color: 'var(--chart-1)',
      },
      active: {
        label: t('dashboard:chart.activeLabel'),
        color: 'var(--chart-2)',
      },
    }),
    [t]
  )

  const chartData = useMemo(() => {
    if (!summary) return []
    return [
      {
        module: t('common:nav.products'),
        total: summary.products.total,
        active: summary.products.active,
      },
      {
        module: t('common:nav.users'),
        total: summary.users.total,
        active: summary.users.active,
      },
      {
        module: t('common:nav.roles'),
        total: summary.roles.total,
        active: summary.roles.active,
      },
      {
        module: t('common:nav.permissions'),
        total: summary.permissions.total,
        active: summary.permissions.active,
      },
      {
        module: t('common:nav.menus'),
        total: summary.menus.total,
        active: summary.menus.active,
      },
    ]
  }, [summary, t])

  return (
    <Main>
      <BasicPage
        title={t('dashboard:title')}
        description={t('dashboard:description')}
        actions={
          canView ? (
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              <RefreshCw
                className={`mr-2 size-4 ${isFetching ? 'animate-spin' : ''}`}
              />
              {t('common:actions.refresh')}
            </Button>
          ) : null
        }
      >
        {!canView ? (
          <Card>
            <CardContent className='flex flex-col items-center justify-center gap-2 py-12 text-center'>
              <AlertTriangle className='size-10 text-muted-foreground' />
              <p className='font-medium'>
                {t('errors:access.unauthorizedTitle')}
              </p>
              <p className='text-sm text-muted-foreground'>
                {t('errors:access.unauthorizedDescription')}
              </p>
            </CardContent>
          </Card>
        ) : isPending ? (
          <div className='space-y-6' aria-busy='true'>
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-5'>
              {Array.from({ length: 5 }, (_, index) => (
                <Card key={index}>
                  <CardHeader className='pb-2'>
                    <Skeleton className='h-4 w-24' />
                  </CardHeader>
                  <CardContent className='space-y-2'>
                    <Skeleton className='h-8 w-16' />
                    <Skeleton className='h-3 w-32' />
                  </CardContent>
                </Card>
              ))}
            </div>
            <Card>
              <CardHeader>
                <Skeleton className='h-5 w-48' />
              </CardHeader>
              <CardContent>
                <Skeleton className='h-72 w-full' />
              </CardContent>
            </Card>
          </div>
        ) : isError ? (
          <Card className='border-destructive/40'>
            <CardHeader>
              <CardTitle className='flex items-center gap-2 text-destructive'>
                <AlertTriangle className='size-5' />
                {t('errors:access.errorTitle')}
              </CardTitle>
              <CardDescription>
                {getErrorMessage(error, t('errors:access.errorDescription'))}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                type='button'
                variant='outline'
                disabled={isFetching}
                onClick={() => void refetch()}
              >
                <RefreshCw
                  className={`mr-2 size-4 ${isFetching ? 'animate-spin' : ''}`}
                />
                {t('common:actions.retry')}
              </Button>
            </CardContent>
          </Card>
        ) : !summary ? (
          <Card>
            <CardContent className='py-10'>
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant='icon'>
                    <FolderOpen />
                  </EmptyMedia>
                  <EmptyTitle>{t('dashboard:empty.title')}</EmptyTitle>
                  <EmptyDescription>
                    {t('dashboard:empty.description')}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </CardContent>
          </Card>
        ) : (
          <div className='space-y-6'>
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-5'>
              <Card>
                <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                  <CardTitle className='text-sm font-medium'>
                    {t('dashboard:kpi.productsTitle')}
                  </CardTitle>
                  <Package className='size-4 text-muted-foreground' />
                </CardHeader>
                <CardContent>
                  <div className='text-2xl font-bold'>
                    {formatNumber(summary.products.total)}
                  </div>
                  <p className='text-xs text-muted-foreground'>
                    {t('dashboard:kpi.productsActive', {
                      count: formatNumber(summary.products.active),
                    })}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                  <CardTitle className='text-sm font-medium'>
                    {t('dashboard:kpi.usersTitle')}
                  </CardTitle>
                  <Users className='size-4 text-muted-foreground' />
                </CardHeader>
                <CardContent>
                  <div className='text-2xl font-bold'>
                    {formatNumber(summary.users.total)}
                  </div>
                  <p className='text-xs text-muted-foreground'>
                    {t('dashboard:kpi.usersActive', {
                      count: formatNumber(summary.users.active),
                    })}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                  <CardTitle className='text-sm font-medium'>
                    {t('dashboard:kpi.rolesTitle')}
                  </CardTitle>
                  <Shield className='size-4 text-muted-foreground' />
                </CardHeader>
                <CardContent>
                  <div className='text-2xl font-bold'>
                    {formatNumber(summary.roles.total)}
                  </div>
                  <p className='text-xs text-muted-foreground'>
                    {t('dashboard:kpi.rolesActive', {
                      count: formatNumber(summary.roles.active),
                    })}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                  <CardTitle className='text-sm font-medium'>
                    {t('dashboard:kpi.permissionsTitle')}
                  </CardTitle>
                  <KeyRound className='size-4 text-muted-foreground' />
                </CardHeader>
                <CardContent>
                  <div className='text-2xl font-bold'>
                    {formatNumber(summary.permissions.total)}
                  </div>
                  <p className='text-xs text-muted-foreground'>
                    {t('dashboard:kpi.permissionsActive', {
                      count: formatNumber(summary.permissions.active),
                    })}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                  <CardTitle className='text-sm font-medium'>
                    {t('dashboard:kpi.menusTitle')}
                  </CardTitle>
                  <ListTree className='size-4 text-muted-foreground' />
                </CardHeader>
                <CardContent>
                  <div className='text-2xl font-bold'>
                    {formatNumber(summary.menus.total)}
                  </div>
                  <p className='text-xs text-muted-foreground'>
                    {t('dashboard:kpi.menusActive', {
                      count: formatNumber(summary.menus.active),
                    })}
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className='grid gap-4 @4xl/content:grid-cols-7'>
              <Card className='min-w-0 @4xl/content:col-span-4'>
                <CardHeader className='px-4 sm:px-6'>
                  <CardTitle className='flex items-center gap-2 text-base'>
                    <BarChart3 className='size-4 shrink-0 text-primary' />
                    {t('dashboard:chart.title')}
                  </CardTitle>
                  <CardDescription>
                    {t('dashboard:chart.description')}
                  </CardDescription>
                </CardHeader>
                <CardContent className='px-4 sm:px-6'>
                  <Suspense fallback={<Skeleton className='h-72 w-full' />}>
                    <DashboardChart data={chartData} config={chartConfig} />
                  </Suspense>
                </CardContent>
              </Card>

              <Card className='min-w-0 @4xl/content:col-span-3'>
                <CardHeader className='px-4 sm:px-6'>
                  <CardTitle className='text-base'>
                    {t('dashboard:overview.title')}
                  </CardTitle>
                  <CardDescription>
                    {t('dashboard:overview.description')}
                  </CardDescription>
                </CardHeader>
                <CardContent className='px-4 sm:px-6'>
                  <div className='divide-y text-sm'>
                    {chartData.map((row) => {
                      const ratio = row.total > 0 ? row.active / row.total : 0
                      return (
                        <div
                          key={row.module}
                          className='flex items-center justify-between gap-3 py-2.5'
                        >
                          <span
                            className='min-w-0 truncate font-medium'
                            title={row.module}
                          >
                            {row.module}
                          </span>
                          <div className='flex shrink-0 items-center gap-3 text-muted-foreground tabular-nums sm:gap-4'>
                            <span className='whitespace-nowrap'>
                              {`${formatNumber(row.active)} / ${formatNumber(row.total)}`}
                            </span>
                            <span className='min-w-14 text-right font-semibold whitespace-nowrap text-foreground'>
                              {formatPercent(ratio)}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </BasicPage>
    </Main>
  )
}

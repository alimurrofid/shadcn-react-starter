import { useMemo } from 'react'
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
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { getErrorMessage } from '@/api/errors'
import { queryKeys } from '@/api/query-keys'
import { getDashboardSummary } from '@/api/services/dashboard'
import { useAuthStore } from '@/stores/auth-store'
import { formatNumber, formatPercent } from '@/lib/formatters'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { BasicPage } from '@/components/global-layout/basic-page'
import { Main } from '@/components/layout/main'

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
    queryFn: getDashboardSummary,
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
        active: summary.roles.total,
      },
      {
        module: t('common:nav.permissions'),
        total: summary.permissions.total,
        active: summary.permissions.total,
      },
      {
        module: t('common:nav.menus'),
        total: summary.menus.total,
        active: summary.menus.total,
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
                      count: summary.products.active,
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
                      count: summary.users.active,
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
                    {t('dashboard:kpi.rolesHint')}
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
                    {t('dashboard:kpi.permissionsHint')}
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
                    {t('dashboard:kpi.menusHint')}
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className='grid gap-4 lg:grid-cols-7'>
              <Card className='lg:col-span-4'>
                <CardHeader>
                  <CardTitle className='flex items-center gap-2 text-base'>
                    <BarChart3 className='size-4 text-primary' />
                    {t('dashboard:chart.title')}
                  </CardTitle>
                  <CardDescription>
                    {t('dashboard:chart.description')}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className='h-72 w-full'>
                    <BarChart data={chartData}>
                      <CartesianGrid vertical={false} />
                      <XAxis
                        dataKey='module'
                        tickLine={false}
                        axisLine={false}
                        fontSize={12}
                      />
                      <YAxis
                        allowDecimals={false}
                        tickLine={false}
                        axisLine={false}
                        fontSize={12}
                      />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar
                        dataKey='total'
                        fill='var(--color-total)'
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey='active'
                        fill='var(--color-active)'
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ChartContainer>
                </CardContent>
              </Card>

              <Card className='lg:col-span-3'>
                <CardHeader>
                  <CardTitle className='text-base'>
                    {t('dashboard:overview.title')}
                  </CardTitle>
                  <CardDescription>
                    {t('dashboard:overview.description')}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className='divide-y text-sm'>
                    {chartData.map((row) => {
                      const ratio = row.total > 0 ? row.active / row.total : 0
                      return (
                        <div
                          key={row.module}
                          className='flex items-center justify-between py-2.5'
                        >
                          <span className='font-medium'>{row.module}</span>
                          <div className='flex items-center gap-4 text-muted-foreground tabular-nums'>
                            <span>
                              {formatNumber(row.active)} /{' '}
                              {formatNumber(row.total)}
                            </span>
                            <span className='w-12 text-right font-semibold text-foreground'>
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

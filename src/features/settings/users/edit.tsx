import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { useParams, useNavigate } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { queryKeys } from '@/api/query-keys'
import { getUser } from '@/api/services/users'
import { refreshAuthContextSafely, useAuthStore } from '@/stores/auth-store'
import { getErrorMessage } from '@/lib/error-message'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { Main } from '@/components/layout/main'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { SettingsLoadErrorCard } from '../components/settings-states'
import { UserForm } from './components/user-form'
import { useUserMutations } from './hooks/use-user-mutations'

export function UserEditRoutePage() {
  const { id } = useParams({ from: '/_authenticated/settings/users/$id/edit' })
  return <UserEditPage rawId={id} />
}

function UserEditPage({ rawId }: { rawId: string }) {
  const { t } = useTranslation(['settings', 'common'])
  const navigate = useNavigate()
  const mutations = useUserMutations()
  const currentUserId = useAuthStore((state) => state.user?.m_users_id)
  const refreshMe = useAuthStore((state) => state.refreshMe)

  const userId = Number(rawId)
  const isValidUserId = Number.isInteger(userId) && userId > 0

  const {
    data: user,
    error,
    isError,
    isFetching,
    isPending,
    refetch,
  } = useQuery({
    queryKey: queryKeys.users.detail(userId),
    queryFn: ({ signal }) => getUser(userId, signal),
    enabled: isValidUserId,
  })

  const goBack = () => {
    void navigate({ to: '/settings/users' })
  }

  const handleSaved = async (savedUserId: number) => {
    if (savedUserId === currentUserId) {
      await refreshAuthContextSafely(refreshMe, 'users-edit')
    }
    goBack()
  }

  return (
    <Main>
      <div className='space-y-4'>
        <Breadcrumbs current={t('settings:users.editTitle')} />
        {isValidUserId && isPending ? (
          <Card className='w-full'>
            <CardHeader>
              <Skeleton className='h-6 w-40' />
              <Skeleton className='h-4 w-64' />
            </CardHeader>
            <CardContent className='grid gap-4 md:grid-cols-2'>
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className='h-10 w-full' />
              ))}
            </CardContent>
          </Card>
        ) : !isValidUserId || isError ? (
          <SettingsLoadErrorCard
            title={t('settings:users.detailErrorTitle')}
            description={
              isValidUserId
                ? getErrorMessage(error, t('settings:users.detailError'))
                : t('settings:users.invalidId')
            }
            isFetching={isFetching}
            onRetry={isValidUserId ? () => void refetch() : undefined}
            extraAction={
              <Button type='button' variant='outline' onClick={goBack}>
                {t('common:actions.back')}
              </Button>
            }
          />
        ) : user ? (
          <Card className='w-full'>
            <CardHeader className='flex flex-row items-center gap-4 space-y-0'>
              <Button
                type='button'
                variant='outline'
                size='icon'
                className='size-9 shrink-0'
                aria-label={t('settings:users.backToList')}
                onClick={goBack}
              >
                <ArrowLeft className='size-4' />
              </Button>
              <div className='space-y-1'>
                <CardTitle>{t('settings:users.editTitle')}</CardTitle>
                <CardDescription>
                  {t('settings:users.editDesc')}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <UserForm
                mode='edit'
                user={user}
                mutations={mutations}
                onSaved={handleSaved}
                onCancel={goBack}
              />
            </CardContent>
          </Card>
        ) : null}
      </div>
    </Main>
  )
}

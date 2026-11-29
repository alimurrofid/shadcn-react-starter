import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { queryKeys } from '@/api/query-keys'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { Main } from '@/components/layout/main'
import { UserForm } from './components/user-form'

export function UserCreatePage() {
  const { t } = useTranslation('settings')
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const goBack = () => {
    void navigate({ to: '/settings/users' as never })
  }

  const handleSaved = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.userAccess.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary }),
    ])
    goBack()
  }

  return (
    <Main>
      <div className='space-y-4'>
        <Breadcrumbs current={t('users.createTitle')} />
        <Card className='w-full'>
          <CardHeader className='flex flex-row items-center gap-4 space-y-0'>
            <Button
              type='button'
              variant='outline'
              size='icon'
              className='size-9 shrink-0'
              aria-label={t('users.backToList')}
              onClick={goBack}
            >
              <ArrowLeft className='size-4' />
            </Button>
            <div className='space-y-1'>
              <CardTitle>{t('users.createTitle')}</CardTitle>
              <CardDescription>{t('users.createDesc')}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <UserForm mode='create' onSaved={handleSaved} onCancel={goBack} />
          </CardContent>
        </Card>
      </div>
    </Main>
  )
}

import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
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
import { useUserMutations } from './hooks/use-user-mutations'

export function UserCreatePage() {
  const { t } = useTranslation('settings')
  const navigate = useNavigate()
  const mutations = useUserMutations()

  const goBack = () => {
    void navigate({ to: '/settings/users' })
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
            <UserForm
              mode='create'
              mutations={mutations}
              onSaved={goBack}
              onCancel={goBack}
            />
          </CardContent>
        </Card>
      </div>
    </Main>
  )
}

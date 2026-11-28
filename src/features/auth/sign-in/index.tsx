import { useTranslation } from 'react-i18next'
import { useSearch } from '@tanstack/react-router'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AuthLayout } from '../auth-layout'
import { UserAuthForm } from './components/user-auth-form'

export function SignIn() {
  const { t } = useTranslation('auth')
  const { redirect } = useSearch({ from: '/(auth)/auth/sign-in' })

  return (
    <AuthLayout>
      <Card className='w-full max-w-105 rounded-2xl border-border/80 bg-card/85 shadow-lg backdrop-blur-md sm:shadow-xl dark:bg-card/75'>
        <CardHeader className='space-y-2 pb-6 text-center'>
          <CardTitle className='text-2xl font-bold tracking-tight'>
            {t('signIn.title')}
          </CardTitle>
          <CardDescription className='text-sm text-muted-foreground'>
            {t('signIn.description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UserAuthForm redirectTo={redirect} />
        </CardContent>
      </Card>
    </AuthLayout>
  )
}

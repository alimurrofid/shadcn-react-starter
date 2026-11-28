import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Logo } from '@/assets/logo'
import { LanguageChange } from '@/components/language-change'

interface AuthLayoutProps {
  children: ReactNode
}

export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useTranslation('common')

  return (
    <div className='relative container grid h-svh max-w-none items-center justify-center'>
      <div className='absolute top-4 right-4'>
        <LanguageChange />
      </div>
      <div className='mx-auto flex w-full flex-col justify-center space-y-2 py-8 sm:p-8'>
        <div className='mb-4 flex items-center justify-center'>
          <Logo className='mr-2' />
          <h1 className='text-xl font-medium'>{t('app.name')}</h1>
        </div>
        {children}
      </div>
    </div>
  )
}

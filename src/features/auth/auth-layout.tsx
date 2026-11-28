import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Logo } from '@/assets/logo'
import { ThemeSwitch } from '@/components/theme-switch'

interface AuthLayoutProps {
  children: ReactNode
}

export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useTranslation('common')
  const year = new Date().getFullYear()

  return (
    <div className='relative flex min-h-screen flex-col justify-between overflow-hidden bg-background p-4 sm:p-6 md:p-8'>
      <div
        aria-hidden='true'
        className='pointer-events-none absolute top-1/2 left-1/2 h-112.5 w-145 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/15 blur-[130px] dark:bg-primary/20'
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-primary/10 blur-[100px]'
      />
      <div
        aria-hidden='true'
        className='pointer-events-none absolute -top-24 -right-24 h-75 w-75 rounded-full bg-primary/10 blur-[100px]'
      />

      <header className='relative z-10 flex items-center justify-between'>
        <div className='flex items-center gap-2.5'>
          <div className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs'>
            <Logo className='size-5' />
          </div>
          <div className='leading-tight'>
            <span className='block font-semibold tracking-tight text-foreground'>
              {t('app.name')}
            </span>
            <span className='block text-xs text-muted-foreground'>
              {t('app.subtitle')}
            </span>
          </div>
        </div>

        <ThemeSwitch variant='outline' className='size-8 rounded-md' />
      </header>

      <main className='relative z-10 my-auto flex w-full justify-center py-6'>
        {children}
      </main>

      <footer className='relative z-10 text-center text-xs text-muted-foreground'>
        &copy; {year} {t('app.name')}
      </footer>
    </div>
  )
}

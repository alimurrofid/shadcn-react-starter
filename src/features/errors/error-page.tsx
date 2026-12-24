import { useTranslation } from 'react-i18next'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import { flattenNavTree } from '@/lib/menu-tree'
import { navigateToInternalUrl } from '@/lib/navigate'
import { isSafeInternalPath } from '@/lib/redirect'
import { cn } from '@/lib/utils'
import { FORBIDDEN_PATH, HOME_PATH, LOGIN_PATH } from '@/constants/app'
import { Button } from '@/components/ui/button'

type ErrorPageCode = '401' | '403' | '404' | '419' | '500' | '503'

interface ErrorPageProps {
  code: ErrorPageCode
  className?: string
  minimal?: boolean
}

const PROFILE_FALLBACK_PATH = '/settings/profile'

export function ErrorPage({
  code,
  className,
  minimal = false,
}: ErrorPageProps) {
  const navigate = useNavigate()
  const { history } = useRouter()
  const { t } = useTranslation(['errors', 'common'])
  const menus = useAuthStore((state) => state.menus)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const logout = useAuthStore((state) => state.logout)

  const firstAllowedRoute =
    code === '403'
      ? (flattenNavTree(menus).find(
          (item) => isSafeInternalPath(item.url) && item.url !== FORBIDDEN_PATH
        )?.url ?? null)
      : null

  const forbiddenTarget = firstAllowedRoute ?? PROFILE_FALLBACK_PATH
  const primaryLabel =
    code === '403'
      ? firstAllowedRoute === HOME_PATH
        ? t('errors:pages.403.primaryAction')
        : firstAllowedRoute
          ? t('errors:pages.403.openAllowed')
          : t('errors:pages.403.openProfile')
      : t(`errors:pages.${code}.primaryAction`)

  const handlePrimaryAction = () => {
    if (code === '401' || code === '419') {
      void navigate({ to: LOGIN_PATH, replace: true })
      return
    }
    if (code === '403') {
      void navigateToInternalUrl(navigate, forbiddenTarget, { replace: true })
      return
    }
    if (code === '500' || code === '503') {
      window.location.reload()
      return
    }
    void navigate({ to: HOME_PATH })
  }

  const handleSecondaryAction = () => {
    if (code === '500') {
      void navigate({ to: HOME_PATH })
      return
    }
    history.go(-1)
  }

  const handleSignOut = () => {
    void logout().finally(() => {
      void navigate({ to: LOGIN_PATH, replace: true })
    })
  }

  return (
    <div className={cn('h-svh w-full', className)}>
      <div className='m-auto flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center'>
        {!minimal && (
          <h1 className='text-[7rem] leading-tight font-bold tracking-tight'>
            {t(`errors:pages.${code}.code`)}
          </h1>
        )}
        <span className='text-lg font-medium'>
          {t(`errors:pages.${code}.subtitle`)}
        </span>
        <p className='max-w-md text-muted-foreground'>
          {t(`errors:pages.${code}.description`)}
        </p>
        {!minimal && (
          <div className='mt-6 flex flex-wrap justify-center gap-4'>
            <Button variant='outline' onClick={handleSecondaryAction}>
              {t(`errors:pages.${code}.secondaryAction`)}
            </Button>
            <Button onClick={handlePrimaryAction}>{primaryLabel}</Button>
            {code === '403' && isAuthenticated && (
              <Button variant='ghost' onClick={handleSignOut}>
                {t('common:userMenu.signOut')}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

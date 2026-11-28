import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useRouterState } from '@tanstack/react-router'
import { ChevronRight, Home } from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { findMenuTrail } from '@/lib/menu-tree'
import { HOME_PATH } from '@/constants/app'

export function Breadcrumbs() {
  const { t } = useTranslation('common')
  const menus = useAuthStore((state) => state.menus)
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  const trail = findMenuTrail(menus, pathname, t)

  if (trail.length === 0) {
    return null
  }

  return (
    <nav
      aria-label='Breadcrumb'
      className='flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground'
    >
      <Link
        to={HOME_PATH}
        className='inline-flex items-center hover:text-foreground'
        aria-label={t('nav.home')}
      >
        <Home className='size-4' />
      </Link>
      {trail.map((node, index) => {
        const isLast = index === trail.length - 1
        return (
          <Fragment key={node.id}>
            <ChevronRight className='size-3.5 shrink-0 text-muted-foreground/60' />
            {node.url && !isLast ? (
              <Link
                to={node.url as never}
                className='transition-colors hover:text-foreground'
              >
                {node.title}
              </Link>
            ) : (
              <span
                className={
                  isLast
                    ? 'font-medium text-foreground'
                    : 'text-muted-foreground'
                }
              >
                {node.title}
              </span>
            )}
          </Fragment>
        )
      })}
    </nav>
  )
}

import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'
import { useRouterState } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { findMenuTrail } from '@/lib/menu-tree'
import { DynamicLink } from '@/components/navigation/dynamic-link'

interface BreadcrumbsProps {
  current?: string
}

interface BreadcrumbEntry {
  key: string
  title: string
  url: string | null
}

export function Breadcrumbs({ current }: BreadcrumbsProps) {
  const { t } = useTranslation('common')
  const menus = useAuthStore((state) => state.menus)
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  const trail = findMenuTrail(menus, pathname, t)
  const items: BreadcrumbEntry[] = trail.map((node) => ({
    key: String(node.id),
    title: node.title,
    url: node.url,
  }))

  const trimmedCurrent = current?.trim()
  if (trimmedCurrent) {
    items.push({
      key: 'current',
      title: trimmedCurrent,
      url: null,
    })
  }

  if (items.length === 0) {
    return null
  }

  return (
    <nav
      aria-label={t('nav.breadcrumb')}
      className='flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground'
    >
      {items.map((item, index) => {
        const isLast = index === items.length - 1
        return (
          <Fragment key={item.key}>
            {index > 0 && (
              <ChevronRight className='size-3.5 shrink-0 text-muted-foreground/60' />
            )}
            {item.url && !isLast ? (
              <DynamicLink
                to={item.url}
                className='transition-colors hover:text-foreground'
              >
                {item.title}
              </DynamicLink>
            ) : (
              <span
                aria-current={isLast ? 'page' : undefined}
                className={
                  isLast
                    ? 'font-medium text-foreground'
                    : 'text-muted-foreground'
                }
              >
                {item.title}
              </span>
            )}
          </Fragment>
        )
      })}
    </nav>
  )
}

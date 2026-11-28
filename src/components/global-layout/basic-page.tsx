import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { BasicHeader } from './basic-header'

interface BasicPageProps {
  title: string
  description?: string
  actions?: ReactNode
  sticky?: boolean
  className?: string
  children: ReactNode
}

export function BasicPage({
  title,
  description,
  actions,
  sticky = false,
  className,
  children,
}: BasicPageProps) {
  return (
    <section className={cn('space-y-6', className)}>
      <BasicHeader
        title={title}
        description={description}
        actions={actions}
        sticky={sticky}
      />
      {children}
    </section>
  )
}

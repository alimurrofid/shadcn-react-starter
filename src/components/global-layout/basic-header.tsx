import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface BasicHeaderProps {
  title: string
  description?: string
  actions?: ReactNode
  sticky?: boolean
  className?: string
}

export function BasicHeader({
  title,
  description,
  actions,
  sticky = false,
  className,
}: BasicHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between',
        sticky &&
          'sticky top-16 z-10 -mx-4 border-b bg-background/95 px-4 py-3 backdrop-blur-sm',
        className
      )}
    >
      <div className='space-y-1'>
        <h1 className='text-2xl font-bold tracking-tight'>{title}</h1>
        {description && (
          <p className='text-sm text-muted-foreground'>{description}</p>
        )}
      </div>
      {actions && (
        <div className='flex flex-wrap items-center gap-2'>{actions}</div>
      )}
    </div>
  )
}

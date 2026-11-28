import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Empty({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot='empty'
      className={cn(
        'flex min-w-0 flex-1 flex-col items-center justify-center gap-4 rounded-lg border-dashed p-6 text-center text-balance md:p-10',
        className
      )}
      {...props}
    />
  )
}

export function EmptyHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot='empty-header'
      className={cn(
        'flex max-w-sm flex-col items-center gap-2 text-center',
        className
      )}
      {...props}
    />
  )
}

interface EmptyMediaProps extends ComponentProps<'div'> {
  variant?: 'default' | 'icon'
}

export function EmptyMedia({
  className,
  variant = 'default',
  ...props
}: EmptyMediaProps) {
  return (
    <div
      data-slot='empty-media'
      data-variant={variant}
      className={cn(
        'mb-1 flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0',
        variant === 'icon' &&
          'size-10 rounded-lg bg-muted text-muted-foreground [&_svg:not([class*="size-"])]:size-5',
        className
      )}
      {...props}
    />
  )
}

export function EmptyTitle({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot='empty-title'
      className={cn('text-base font-medium tracking-tight', className)}
      {...props}
    />
  )
}

export function EmptyDescription({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      data-slot='empty-description'
      className={cn(
        'text-sm/relaxed text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary',
        className
      )}
      {...props}
    />
  )
}

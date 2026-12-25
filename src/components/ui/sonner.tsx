import {
  CircleCheck,
  Info,
  Loader2,
  OctagonX,
  TriangleAlert,
  X,
} from 'lucide-react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'
import { useThemeStore } from '@/stores/theme-store'
import { cn } from '@/lib/utils'

const DEFAULT_ICONS = {
  success: (
    <CircleCheck className='size-4 text-emerald-600 dark:text-emerald-400' />
  ),
  info: <Info className='size-4 text-blue-600 dark:text-blue-400' />,
  warning: (
    <TriangleAlert className='size-4 text-amber-600 dark:text-amber-400' />
  ),
  error: <OctagonX className='size-4 text-rose-600 dark:text-rose-400' />,
  loading: <Loader2 className='size-4 animate-spin' />,
  close: <X className='size-4' />,
}

export function Toaster({ className, style, icons, ...props }: ToasterProps) {
  const colorMode = useThemeStore((state) => state.colorMode)

  return (
    <Sonner
      theme={colorMode as ToasterProps['theme']}
      position='top-right'
      richColors
      closeButton
      duration={4000}
      icons={{ ...DEFAULT_ICONS, ...icons }}
      className={cn('toaster group', className)}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
          ...style,
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

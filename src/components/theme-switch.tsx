import type { ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Moon, Sun } from 'lucide-react'
import { useThemeStore } from '@/stores/theme-store'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface ThemeSwitchProps {
  variant?: ComponentProps<typeof Button>['variant']
  size?: ComponentProps<typeof Button>['size']
  className?: string
}

export function ThemeSwitch({
  variant = 'ghost',
  size = 'icon',
  className,
}: ThemeSwitchProps = {}) {
  const { t } = useTranslation('common')
  const colorMode = useThemeStore((state) => state.colorMode)
  const setColorMode = useThemeStore((state) => state.setColorMode)

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant={variant}
          size={size}
          className={className ?? 'scale-95 rounded-full'}
          aria-label={t('theme.mode')}
          title={t('theme.mode')}
        >
          <Sun className='size-[1.2rem] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90' />
          <Moon className='absolute size-[1.2rem] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0' />
          <span className='sr-only'>{t('theme.mode')}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuItem onClick={() => setColorMode('light')}>
          {t('theme.light')}
          <Check
            size={14}
            className={cn('ml-auto', colorMode !== 'light' && 'hidden')}
          />
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setColorMode('dark')}>
          {t('theme.dark')}
          <Check
            size={14}
            className={cn('ml-auto', colorMode !== 'dark' && 'hidden')}
          />
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setColorMode('system')}>
          {t('theme.system')}
          <Check
            size={14}
            className={cn('ml-auto', colorMode !== 'system' && 'hidden')}
          />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

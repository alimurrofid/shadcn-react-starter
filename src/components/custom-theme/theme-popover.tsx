import { useTranslation } from 'react-i18next'
import { Check, Moon, Palette, RotateCcw, Sun, SunMoon } from 'lucide-react'
import { useSidebarConfigStore } from '@/stores/sidebar-config-store'
import { useThemeStore } from '@/stores/theme-store'
import { cn } from '@/lib/utils'
import {
  MENU_MODES,
  type MenuMode,
  RADIUS_OPTIONS,
  THEME_PRESETS,
} from '@/constants/themes'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

export function ThemePopover() {
  const { t } = useTranslation('common')
  const theme = useThemeStore((state) => state.theme)
  const radius = useThemeStore((state) => state.radius)
  const colorMode = useThemeStore((state) => state.colorMode)
  const setTheme = useThemeStore((state) => state.setTheme)
  const setRadius = useThemeStore((state) => state.setRadius)
  const setColorMode = useThemeStore((state) => state.setColorMode)
  const resetTheme = useThemeStore((state) => state.resetTheme)

  const menuMode = useSidebarConfigStore((state) => state.menuMode)
  const setMenuMode = useSidebarConfigStore((state) => state.setMenuMode)
  const resetSidebarConfig = useSidebarConfigStore(
    (state) => state.resetSidebarConfig
  )

  const menuModeLabel: Record<MenuMode, string> = {
    hover: t('theme.hover'),
    collapsible: t('theme.collapsible'),
    vercel: t('theme.vercel'),
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant='ghost'
          size='icon'
          className='scale-95 rounded-full'
          aria-label={t('theme.title')}
          title={t('theme.customColor')}
        >
          <Palette className='size-[1.2rem]' />
        </Button>
      </PopoverTrigger>
      <PopoverContent align='end' className='w-80 space-y-4'>
        <div className='flex items-center justify-between'>
          <div>
            <p className='text-sm font-semibold'>{t('theme.title')}</p>
            <p className='text-xs text-muted-foreground'>
              {t('theme.settings')}
            </p>
          </div>
          <Button
            variant='ghost'
            size='icon'
            className='size-8'
            aria-label={t('theme.reset')}
            title={t('theme.reset')}
            onClick={() => {
              resetTheme()
              resetSidebarConfig()
            }}
          >
            <RotateCcw className='size-4' />
          </Button>
        </div>

        <div className='space-y-2'>
          <p className='text-xs font-medium text-muted-foreground'>
            {t('theme.colorPreset')}
          </p>
          <div className='grid grid-cols-4 gap-2'>
            {THEME_PRESETS.map((preset) => {
              const selected = theme === preset.name
              return (
                <button
                  key={preset.name}
                  type='button'
                  onClick={() => setTheme(preset.name)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-xs transition-colors hover:bg-accent',
                    selected && 'border-primary bg-accent font-medium'
                  )}
                >
                  <span
                    className='flex size-3.5 shrink-0 items-center justify-center rounded-full border'
                    style={{ backgroundColor: preset.swatch }}
                  >
                    {selected && <Check className='size-2.5 text-white' />}
                  </span>
                  <span className='truncate'>{preset.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className='space-y-2'>
          <p className='text-xs font-medium text-muted-foreground'>
            {t('theme.radius')}
          </p>
          <div className='grid grid-cols-6 gap-1.5'>
            {RADIUS_OPTIONS.map((value) => (
              <Button
                key={value}
                type='button'
                variant={radius === value ? 'default' : 'outline'}
                size='sm'
                className='h-7 px-0 text-xs'
                onClick={() => setRadius(value)}
              >
                {value}
              </Button>
            ))}
          </div>
        </div>

        <div className='space-y-2'>
          <p className='text-xs font-medium text-muted-foreground'>
            {t('theme.mode')}
          </p>
          <div className='grid grid-cols-3 gap-2'>
            <Button
              type='button'
              variant={colorMode === 'light' ? 'default' : 'outline'}
              size='sm'
              className='h-8 text-xs'
              onClick={() => setColorMode('light')}
            >
              <Sun className='mr-1.5 size-3.5' />
              {t('theme.light')}
            </Button>
            <Button
              type='button'
              variant={colorMode === 'dark' ? 'default' : 'outline'}
              size='sm'
              className='h-8 text-xs'
              onClick={() => setColorMode('dark')}
            >
              <Moon className='mr-1.5 size-3.5' />
              {t('theme.dark')}
            </Button>
            <Button
              type='button'
              variant={colorMode === 'system' ? 'default' : 'outline'}
              size='sm'
              className='h-8 text-xs'
              onClick={() => setColorMode('system')}
            >
              <SunMoon className='mr-1.5 size-3.5' />
              {t('theme.system')}
            </Button>
          </div>
        </div>

        <div className='space-y-2'>
          <p className='text-xs font-medium text-muted-foreground'>
            {t('theme.menuLayout')}
          </p>
          <div className='grid grid-cols-3 gap-2'>
            {MENU_MODES.map((mode) => (
              <Button
                key={mode}
                type='button'
                variant={menuMode === mode ? 'default' : 'outline'}
                size='sm'
                className='h-8 text-xs'
                onClick={() => setMenuMode(mode)}
              >
                {menuModeLabel[mode]}
              </Button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

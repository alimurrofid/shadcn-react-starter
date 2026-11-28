import { type SVGProps } from 'react'
import { useTranslation } from 'react-i18next'
import { Root as Radio, Item } from '@radix-ui/react-radio-group'
import { CircleCheck, RotateCcw, Settings } from 'lucide-react'
import { IconLayoutCompact } from '@/assets/custom/icon-layout-compact'
import { IconLayoutDefault } from '@/assets/custom/icon-layout-default'
import { IconLayoutFull } from '@/assets/custom/icon-layout-full'
import { IconSidebarFloating } from '@/assets/custom/icon-sidebar-floating'
import { IconSidebarInset } from '@/assets/custom/icon-sidebar-inset'
import { IconSidebarSidebar } from '@/assets/custom/icon-sidebar-sidebar'
import { IconThemeDark } from '@/assets/custom/icon-theme-dark'
import { IconThemeLight } from '@/assets/custom/icon-theme-light'
import { IconThemeSystem } from '@/assets/custom/icon-theme-system'
import {
  DEFAULT_MENU_MODE,
  DEFAULT_SIDEBAR_COLLAPSIBLE,
  DEFAULT_SIDEBAR_VARIANT,
  useSidebarConfigStore,
} from '@/stores/sidebar-config-store'
import {
  DEFAULT_THEME_PRESET,
  DEFAULT_THEME_RADIUS,
  useThemeStore,
} from '@/stores/theme-store'
import { cn } from '@/lib/utils'
import { DEFAULT_COLOR_MODE } from '@/constants/app'
import {
  COLOR_MODES,
  MENU_MODES,
  type MenuMode,
  RADIUS_OPTIONS,
  SIDEBAR_VARIANTS,
  type SidebarCollapsible,
  THEME_PRESETS,
} from '@/constants/themes'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useSidebar } from '@/components/ui/sidebar'

export function ConfigDrawer() {
  const { t } = useTranslation('common')
  const { setOpen } = useSidebar()
  const resetTheme = useThemeStore((state) => state.resetTheme)
  const resetSidebarConfig = useSidebarConfigStore(
    (state) => state.resetSidebarConfig
  )

  const handleReset = () => {
    setOpen(true)
    resetTheme()
    resetSidebarConfig()
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          size='icon'
          variant='ghost'
          aria-label={t('theme.settings')}
          aria-describedby='config-drawer-description'
          className='rounded-full'
        >
          <Settings aria-hidden='true' />
        </Button>
      </SheetTrigger>
      <SheetContent className='flex flex-col'>
        <SheetHeader className='pb-0 text-left'>
          <SheetTitle>{t('theme.settings')}</SheetTitle>
          <SheetDescription id='config-drawer-description'>
            {t('theme.resetDesc')}
          </SheetDescription>
        </SheetHeader>
        <div className='space-y-6 overflow-y-auto px-4'>
          <ThemeModeConfig />
          <PresetColorConfig />
          <RadiusConfig />
          <SidebarConfig />
          <LayoutConfig />
          <MenuModeConfig />
        </div>
        <SheetFooter className='gap-2'>
          <Button
            variant='destructive'
            onClick={handleReset}
            aria-label={t('theme.reset')}
          >
            {t('actions.reset')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

function SectionTitle({
  title,
  showReset = false,
  onReset,
  className,
}: {
  title: string
  showReset?: boolean
  onReset?: () => void
  className?: string
}) {
  return (
    <div
      className={cn(
        'mb-2 flex items-center gap-2 text-sm font-semibold text-muted-foreground',
        className
      )}
    >
      {title}
      {showReset && onReset && (
        <Button
          size='icon'
          variant='secondary'
          className='size-4 rounded-full'
          onClick={onReset}
        >
          <RotateCcw className='size-3' />
        </Button>
      )}
    </div>
  )
}

function RadioGroupItem({
  item,
  isTheme = false,
}: {
  item: {
    value: string
    label: string
    icon: (props: SVGProps<SVGSVGElement>) => React.ReactElement
  }
  isTheme?: boolean
}) {
  return (
    <Item
      value={item.value}
      className={cn('group outline-none', 'transition duration-200 ease-in')}
      aria-label={`Select ${item.label.toLowerCase()}`}
      aria-describedby={`${item.value}-description`}
    >
      <div
        className={cn(
          'relative rounded-[6px] ring-[1px] ring-border',
          'group-data-[state=checked]:shadow-2xl group-data-[state=checked]:ring-primary',
          'group-focus-visible:ring-2'
        )}
        role='img'
        aria-hidden='true'
      >
        <CircleCheck
          className={cn(
            'size-6 fill-primary stroke-white',
            'group-data-[state=unchecked]:hidden',
            'absolute top-0 right-0 translate-x-1/2 -translate-y-1/2'
          )}
        />
        <item.icon
          className={cn(
            !isTheme &&
              'fill-primary stroke-primary group-data-[state=unchecked]:fill-muted-foreground group-data-[state=unchecked]:stroke-muted-foreground'
          )}
          aria-hidden='true'
        />
      </div>
      <div className='mt-1 text-xs'>{item.label}</div>
    </Item>
  )
}

function ThemeModeConfig() {
  const { t } = useTranslation('common')
  const colorMode = useThemeStore((state) => state.colorMode)
  const setColorMode = useThemeStore((state) => state.setColorMode)

  const iconMap = {
    light: IconThemeLight,
    dark: IconThemeDark,
    system: IconThemeSystem,
  }

  return (
    <div>
      <SectionTitle
        title={t('theme.mode')}
        showReset={colorMode !== DEFAULT_COLOR_MODE}
        onReset={() => setColorMode(DEFAULT_COLOR_MODE)}
      />
      <Radio
        value={colorMode}
        onValueChange={(value) => setColorMode(value as typeof colorMode)}
        className='grid w-full max-w-md grid-cols-3 gap-4'
        aria-label={t('theme.mode')}
      >
        {COLOR_MODES.map((mode) => (
          <RadioGroupItem
            key={mode}
            item={{
              value: mode,
              label: t(`theme.${mode}`),
              icon: iconMap[mode],
            }}
            isTheme
          />
        ))}
      </Radio>
    </div>
  )
}

function PresetColorConfig() {
  const { t } = useTranslation('common')
  const theme = useThemeStore((state) => state.theme)
  const setTheme = useThemeStore((state) => state.setTheme)

  return (
    <div>
      <SectionTitle
        title={t('theme.colorPreset')}
        showReset={theme !== DEFAULT_THEME_PRESET}
        onReset={() => setTheme(DEFAULT_THEME_PRESET)}
      />
      <div className='grid grid-cols-4 gap-2'>
        {THEME_PRESETS.map((preset) => (
          <Button
            key={preset.name}
            type='button'
            size='sm'
            variant={theme === preset.name ? 'default' : 'outline'}
            className='justify-start gap-2 px-2 text-xs'
            onClick={() => setTheme(preset.name)}
          >
            <span
              className='size-3 shrink-0 rounded-full border'
              style={{ backgroundColor: preset.swatch }}
            />
            <span className='truncate'>{preset.label}</span>
          </Button>
        ))}
      </div>
    </div>
  )
}

function RadiusConfig() {
  const { t } = useTranslation('common')
  const radius = useThemeStore((state) => state.radius)
  const setRadius = useThemeStore((state) => state.setRadius)

  return (
    <div>
      <SectionTitle
        title={t('theme.radius')}
        showReset={radius !== DEFAULT_THEME_RADIUS}
        onReset={() => setRadius(DEFAULT_THEME_RADIUS)}
      />
      <div className='grid grid-cols-6 gap-1.5'>
        {RADIUS_OPTIONS.map((value) => (
          <Button
            key={value}
            type='button'
            size='sm'
            variant={radius === value ? 'default' : 'outline'}
            className='h-7 px-0 text-xs'
            aria-pressed={radius === value}
            onClick={() => setRadius(value)}
          >
            {value}
          </Button>
        ))}
      </div>
    </div>
  )
}

function SidebarConfig() {
  const { t } = useTranslation('common')
  const variant = useSidebarConfigStore((state) => state.variant)
  const setVariant = useSidebarConfigStore((state) => state.setVariant)

  const iconMap = {
    inset: IconSidebarInset,
    floating: IconSidebarFloating,
    sidebar: IconSidebarSidebar,
  }

  return (
    <div className='max-md:hidden'>
      <SectionTitle
        title='Sidebar'
        showReset={variant !== DEFAULT_SIDEBAR_VARIANT}
        onReset={() => setVariant(DEFAULT_SIDEBAR_VARIANT)}
      />
      <Radio
        value={variant}
        onValueChange={(value) => setVariant(value as typeof variant)}
        className='grid w-full max-w-md grid-cols-3 gap-4'
        aria-label={t('theme.menuLayout')}
      >
        {SIDEBAR_VARIANTS.map((itemVariant) => (
          <RadioGroupItem
            key={itemVariant}
            item={{
              value: itemVariant,
              label: itemVariant.charAt(0).toUpperCase() + itemVariant.slice(1),
              icon: iconMap[itemVariant],
            }}
          />
        ))}
      </Radio>
    </div>
  )
}

function LayoutConfig() {
  const { open, setOpen } = useSidebar()
  const collapsible = useSidebarConfigStore((state) => state.collapsible)
  const setCollapsible = useSidebarConfigStore((state) => state.setCollapsible)

  const iconMap = {
    offcanvas: IconLayoutFull,
    icon: IconLayoutCompact,
    none: IconLayoutDefault,
  }

  const labelMap = {
    offcanvas: 'Full layout',
    icon: 'Compact',
    none: 'Default',
  }

  const radioState = open ? 'default' : collapsible

  return (
    <div className='max-md:hidden'>
      <SectionTitle
        title='Layout'
        showReset={radioState !== 'default'}
        onReset={() => {
          setOpen(true)
          setCollapsible(DEFAULT_SIDEBAR_COLLAPSIBLE)
        }}
      />
      <Radio
        value={radioState}
        onValueChange={(value) => {
          if (value === 'default') {
            setOpen(true)
            return
          }
          setOpen(false)
          setCollapsible(value as SidebarCollapsible)
        }}
        className='grid w-full max-w-md grid-cols-3 gap-4'
      >
        <RadioGroupItem
          item={{
            value: 'default',
            label: 'Default',
            icon: IconLayoutDefault,
          }}
        />
        {(['icon', 'offcanvas'] as const).map((item) => (
          <RadioGroupItem
            key={item}
            item={{
              value: item,
              label: labelMap[item],
              icon: iconMap[item],
            }}
          />
        ))}
      </Radio>
    </div>
  )
}

function MenuModeConfig() {
  const { t } = useTranslation('common')
  const menuMode = useSidebarConfigStore((state) => state.menuMode)
  const setMenuMode = useSidebarConfigStore((state) => state.setMenuMode)

  const labels: Record<MenuMode, string> = {
    hover: t('theme.hover'),
    collapsible: t('theme.collapsible'),
    vercel: t('theme.vercel'),
  }

  return (
    <div>
      <SectionTitle
        title={t('theme.menuLayout')}
        showReset={menuMode !== DEFAULT_MENU_MODE}
        onReset={() => setMenuMode(DEFAULT_MENU_MODE)}
      />
      <div className='grid grid-cols-3 gap-2'>
        {MENU_MODES.map((mode) => (
          <Button
            key={mode}
            type='button'
            size='sm'
            variant={menuMode === mode ? 'default' : 'outline'}
            className='text-xs'
            onClick={() => setMenuMode(mode)}
          >
            {labels[mode]}
          </Button>
        ))}
      </div>
    </div>
  )
}

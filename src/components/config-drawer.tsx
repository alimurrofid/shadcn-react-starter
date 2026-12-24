import { type SVGProps } from 'react'
import { useTranslation } from 'react-i18next'
import { Root as Radio, Item } from '@radix-ui/react-radio-group'
import { CircleCheck, RotateCcw, Settings } from 'lucide-react'
import { IconLayoutCompact } from '@/assets/custom/icon-layout-compact'
import { IconLayoutDefault } from '@/assets/custom/icon-layout-default'
import { IconLayoutFull } from '@/assets/custom/icon-layout-full'
import { IconMenuCollapsible } from '@/assets/custom/icon-menu-collapsible'
import { IconMenuHover } from '@/assets/custom/icon-menu-hover'
import { IconMenuStacked } from '@/assets/custom/icon-menu-stacked'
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
import { Separator } from '@/components/ui/separator'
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
          className='rounded-full'
        >
          <Settings aria-hidden='true' />
        </Button>
      </SheetTrigger>
      <SheetContent className='flex w-full flex-col gap-0 p-0 sm:max-w-md'>
        <SheetHeader className='border-b px-5 py-4 text-left'>
          <SheetTitle>{t('theme.settings')}</SheetTitle>
          <SheetDescription>{t('theme.resetDesc')}</SheetDescription>
        </SheetHeader>
        <div className='flex-1 space-y-6 overflow-y-auto px-5 py-5'>
          <section className='space-y-4'>
            <h3 className='text-xs font-semibold tracking-wider text-muted-foreground uppercase'>
              {t('theme.appearanceGroup')}
            </h3>
            <div className='space-y-5'>
              <ThemeModeConfig />
              <PresetColorConfig />
              <RadiusConfig />
            </div>
          </section>
          <Separator />
          <section className='space-y-4'>
            <h3 className='text-xs font-semibold tracking-wider text-muted-foreground uppercase'>
              {t('theme.navigationGroup')}
            </h3>
            <div className='space-y-5'>
              <SidebarConfig />
              <LayoutConfig />
              <MenuModeConfig />
            </div>
          </section>
        </div>
        <SheetFooter className='border-t px-5 py-4'>
          <Button
            type='button'
            variant='outline'
            className='w-full gap-2'
            onClick={handleReset}
            aria-label={t('theme.reset')}
          >
            <RotateCcw className='size-4' />
            {t('actions.reset')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

function SelectionCheck({
  size = 'md',
  className,
}: {
  size?: 'sm' | 'md'
  className?: string
}) {
  return (
    <CircleCheck
      data-slot='selection-check'
      aria-hidden='true'
      className={cn(
        'pointer-events-none absolute top-0 right-0 z-10 translate-x-1/2 -translate-y-1/2 fill-primary stroke-primary-foreground',
        size === 'sm' ? 'size-4' : 'size-6',
        className
      )}
    />
  )
}

function getOptionPillClass(selected: boolean) {
  return cn(
    'relative overflow-visible text-xs transition-colors',
    selected &&
      'border-primary bg-primary/10 font-medium text-foreground ring-1 ring-primary hover:bg-primary/15 hover:text-foreground dark:bg-primary/20 dark:hover:bg-primary/25'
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
  const { t } = useTranslation('common')
  return (
    <div
      className={cn(
        'mb-2.5 flex items-center gap-2 text-sm font-medium text-foreground',
        className
      )}
    >
      {title}
      {showReset && onReset && (
        <Button
          size='icon'
          variant='secondary'
          className='size-4 rounded-full'
          aria-label={t('theme.resetSection', { title })}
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
  const { t } = useTranslation('common')
  return (
    <Item
      value={item.value}
      className={cn('group outline-none', 'transition duration-200 ease-in')}
      aria-label={t('theme.selectOption', { label: item.label.toLowerCase() })}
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
        <SelectionCheck className='group-data-[state=unchecked]:hidden' />
        <item.icon
          className={cn(
            !isTheme &&
              'fill-primary stroke-primary group-data-[state=unchecked]:fill-muted-foreground group-data-[state=unchecked]:stroke-muted-foreground'
          )}
          aria-hidden='true'
        />
      </div>
      <div className='mt-1.5 text-xs'>{item.label}</div>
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
        className='grid w-full grid-cols-3 gap-4 pt-1'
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
      <div className='grid grid-cols-4 gap-2.5 pt-1'>
        {THEME_PRESETS.map((preset) => {
          const isSelected = theme === preset.name
          return (
            <Button
              key={preset.name}
              type='button'
              size='sm'
              variant='outline'
              aria-pressed={isSelected}
              className={cn(
                getOptionPillClass(isSelected),
                'h-9 justify-start gap-2 px-2.5'
              )}
              onClick={() => setTheme(preset.name)}
            >
              {isSelected && <SelectionCheck size='sm' />}
              <span
                className='size-3 shrink-0 rounded-full border border-black/10 dark:border-white/20'
                style={{ backgroundColor: preset.swatch }}
              />
              <span className='truncate'>{preset.label}</span>
            </Button>
          )
        })}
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
      <div className='grid grid-cols-6 gap-2 pt-1'>
        {RADIUS_OPTIONS.map((value) => {
          const isSelected = radius === value
          return (
            <Button
              key={value}
              type='button'
              size='sm'
              variant='outline'
              aria-pressed={isSelected}
              className={cn(getOptionPillClass(isSelected), 'h-8 px-0')}
              onClick={() => setRadius(value)}
            >
              {isSelected && <SelectionCheck size='sm' />}
              {value}
            </Button>
          )
        })}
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
        title={t('theme.sidebarStyle')}
        showReset={variant !== DEFAULT_SIDEBAR_VARIANT}
        onReset={() => setVariant(DEFAULT_SIDEBAR_VARIANT)}
      />
      <Radio
        value={variant}
        onValueChange={(value) => setVariant(value as typeof variant)}
        className='grid w-full grid-cols-3 gap-4 pt-1'
        aria-label={t('theme.sidebarStyle')}
      >
        {SIDEBAR_VARIANTS.map((itemVariant) => (
          <RadioGroupItem
            key={itemVariant}
            item={{
              value: itemVariant,
              label: t(`theme.${itemVariant}`),
              icon: iconMap[itemVariant],
            }}
          />
        ))}
      </Radio>
    </div>
  )
}

function LayoutConfig() {
  const { t } = useTranslation('common')
  const { open, setOpen } = useSidebar()
  const collapsible = useSidebarConfigStore((state) => state.collapsible)
  const setCollapsible = useSidebarConfigStore((state) => state.setCollapsible)

  const radioState = open ? 'default' : collapsible

  return (
    <div className='max-md:hidden'>
      <SectionTitle
        title={t('theme.collapseLayout')}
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
        className='grid w-full grid-cols-3 gap-4 pt-1'
        aria-label={t('theme.collapseLayout')}
      >
        <RadioGroupItem
          item={{
            value: 'default',
            label: t('theme.layoutDefault'),
            icon: IconLayoutDefault,
          }}
        />
        <RadioGroupItem
          item={{
            value: 'icon',
            label: t('theme.layoutCompact'),
            icon: IconLayoutCompact,
          }}
        />
        <RadioGroupItem
          item={{
            value: 'offcanvas',
            label: t('theme.layoutFull'),
            icon: IconLayoutFull,
          }}
        />
      </Radio>
    </div>
  )
}

function MenuModeConfig() {
  const { t } = useTranslation('common')
  const menuMode = useSidebarConfigStore((state) => state.menuMode)
  const setMenuMode = useSidebarConfigStore((state) => state.setMenuMode)

  const iconMap: Record<MenuMode, typeof IconMenuHover> = {
    hover: IconMenuHover,
    collapsible: IconMenuCollapsible,
    stacked: IconMenuStacked,
  }

  return (
    <div>
      <SectionTitle
        title={t('theme.menuLayout')}
        showReset={menuMode !== DEFAULT_MENU_MODE}
        onReset={() => setMenuMode(DEFAULT_MENU_MODE)}
      />
      <Radio
        value={menuMode}
        onValueChange={(value) => setMenuMode(value as MenuMode)}
        className='grid w-full grid-cols-3 gap-4 pt-1'
        aria-label={t('theme.menuLayout')}
      >
        {MENU_MODES.map((mode) => (
          <RadioGroupItem
            key={mode}
            item={{
              value: mode,
              label: t(`theme.${mode}`),
              icon: iconMap[mode],
            }}
          />
        ))}
      </Radio>
    </div>
  )
}

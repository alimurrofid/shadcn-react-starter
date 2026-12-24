import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { Laptop, Moon, Sun } from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { useThemeStore } from '@/stores/theme-store'
import { flattenNavTree } from '@/lib/menu-tree'
import { navigateToInternalUrl } from '@/lib/navigate'
import { isSafeInternalPath } from '@/lib/redirect'
import { useSearch } from '@/context/search-provider'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'

export function CommandMenu() {
  const navigate = useNavigate()
  const { t } = useTranslation('common')
  const { open, setOpen } = useSearch()
  const menus = useAuthStore((state) => state.menus)
  const setColorMode = useThemeStore((state) => state.setColorMode)

  const navItems = useMemo(
    () =>
      flattenNavTree(menus, t).filter((item) => isSafeInternalPath(item.url)),
    [menus, t]
  )

  const runCommand = useCallback(
    (command: () => unknown) => {
      setOpen(false)
      command()
    },
    [setOpen]
  )

  return (
    <CommandDialog modal open={open} onOpenChange={setOpen}>
      <CommandInput placeholder={t('nav.commandPlaceholder')} />
      <CommandList className='max-h-72 pr-1'>
        <CommandEmpty>{t('nav.commandEmpty')}</CommandEmpty>
        {navItems.length > 0 && (
          <CommandGroup heading={t('nav.quickActions')}>
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <CommandItem
                  key={item.id}
                  value={`${item.parents.join(' ')} ${item.title} ${item.url}`}
                  onSelect={() => {
                    if (!isSafeInternalPath(item.url)) return
                    runCommand(
                      () => void navigateToInternalUrl(navigate, item.url)
                    )
                  }}
                >
                  <Icon className='mr-2 size-4 text-muted-foreground' />
                  <span>
                    {item.parents.length > 0
                      ? `${item.parents.join(' / ')} / `
                      : ''}
                    {item.title}
                  </span>
                </CommandItem>
              )
            })}
          </CommandGroup>
        )}
        <CommandSeparator />
        <CommandGroup heading={t('nav.themeGroup')}>
          <CommandItem onSelect={() => runCommand(() => setColorMode('light'))}>
            <Sun className='mr-2 size-4' />
            <span>{t('nav.light')}</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => setColorMode('dark'))}>
            <Moon className='mr-2 size-4 scale-90' />
            <span>{t('nav.dark')}</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => setColorMode('system'))}
          >
            <Laptop className='mr-2 size-4' />
            <span>{t('nav.system')}</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}

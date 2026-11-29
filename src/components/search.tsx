import { useTranslation } from 'react-i18next'
import { SearchIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSearch } from '@/context/search-provider'
import { Button } from '@/components/ui/button'
import { Kbd, KbdGroup } from '@/components/ui/kbd'

interface SearchProps {
  className?: string
  placeholder?: string
}

function getShortcutModifier(): '⌘' | 'Ctrl' {
  if (typeof navigator === 'undefined') {
    return 'Ctrl'
  }
  return /Mac OS|Macintosh/i.test(navigator.userAgent) ? '⌘' : 'Ctrl'
}

export function Search({ className = '', placeholder }: SearchProps) {
  const { setOpen } = useSearch()
  const { t } = useTranslation('common')
  const label = placeholder ?? t('nav.searchCommand')
  const modifierKey = getShortcutModifier()

  return (
    <Button
      variant='outline'
      aria-label={label}
      className={cn(
        'group size-9 justify-center rounded-md bg-muted/25 p-0 text-sm font-normal text-muted-foreground shadow-none hover:bg-accent sm:h-8 sm:w-48 sm:flex-none sm:justify-between sm:px-2.5 lg:w-56 xl:w-64',
        className
      )}
      onClick={() => setOpen(true)}
    >
      <span className='flex items-center gap-2'>
        <SearchIcon
          aria-hidden='true'
          className='size-4 text-muted-foreground'
        />
        <span className='hidden text-xs sm:inline'>{label}</span>
      </span>
      <KbdGroup className='hidden sm:inline-flex'>
        <Kbd className='border bg-muted group-hover:bg-accent'>
          {modifierKey}
        </Kbd>
        <Kbd className='border bg-muted group-hover:bg-accent'>K</Kbd>
      </KbdGroup>
    </Button>
  )
}

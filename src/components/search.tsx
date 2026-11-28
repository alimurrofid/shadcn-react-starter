import { useTranslation } from 'react-i18next'
import { SearchIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSearch } from '@/context/search-provider'
import { Button } from './ui/button'

interface SearchProps {
  className?: string
  placeholder?: string
}

export function Search({ className = '', placeholder }: SearchProps) {
  const { setOpen } = useSearch()
  const { t } = useTranslation('common')
  const label = placeholder ?? t('nav.searchCommand')

  return (
    <Button
      variant='outline'
      className={cn(
        'group relative h-8 min-w-0 flex-1 justify-start rounded-md bg-muted/25 text-sm font-normal text-muted-foreground shadow-none hover:bg-accent sm:w-44 sm:flex-none sm:pr-12 lg:w-56 xl:w-64',
        className
      )}
      onClick={() => setOpen(true)}
    >
      <SearchIcon
        aria-hidden='true'
        className='mr-2 size-4 text-muted-foreground'
      />
      <span>{label}</span>
      <kbd className='pointer-events-none absolute top-[0.3rem] right-[0.3rem] hidden h-5 items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 select-none group-hover:bg-accent sm:flex'>
        <span className='text-xs'>⌘</span>K
      </kbd>
    </Button>
  )
}

import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'

export interface EntityCheckboxItem {
  id: number
  label: string
  description?: string | null
  disabled?: boolean
}

interface EntityCheckboxListProps {
  items: EntityCheckboxItem[]
  value: number[]
  onChange: (next: number[]) => void
  disabled?: boolean
  searchPlaceholder?: string
  emptyText?: string
  maxHeightClassName?: string
  className?: string
}

export function EntityCheckboxList({
  items,
  value,
  onChange,
  disabled = false,
  searchPlaceholder,
  emptyText,
  maxHeightClassName = 'h-64',
  className,
}: EntityCheckboxListProps) {
  const { t } = useTranslation('common')
  const [search, setSearch] = useState('')

  const selectedSet = useMemo(() => new Set(value), [value])

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return items
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(query) ||
        (item.description?.toLowerCase().includes(query) ?? false)
    )
  }, [items, search])

  const selectableFilteredIds = useMemo(
    () =>
      filteredItems
        .filter((item) => !item.disabled && !disabled)
        .map((item) => item.id),
    [disabled, filteredItems]
  )

  const toggleItem = (id: number, checked: boolean) => {
    const next = new Set(value)
    if (checked) {
      next.add(id)
    } else {
      next.delete(id)
    }
    onChange(Array.from(next))
  }

  const handleSelectAllFiltered = () => {
    const next = new Set(value)
    for (const id of selectableFilteredIds) {
      next.add(id)
    }
    onChange(Array.from(next))
  }

  const handleClearFiltered = () => {
    const toRemove = new Set(selectableFilteredIds)
    onChange(value.filter((id) => !toRemove.has(id)))
  }

  return (
    <div className={cn('space-y-3', className)}>
      <div className='flex flex-wrap items-center gap-2'>
        <div className='relative min-w-44 flex-1'>
          <Search className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground' />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={
              searchPlaceholder ?? t('checkboxList.searchPlaceholder')
            }
            disabled={disabled}
            className='h-8 pl-8 text-sm'
          />
        </div>
        <div className='flex items-center gap-1.5'>
          <Badge variant='secondary'>
            {t('checkboxList.selectedCount', { count: value.length })}
          </Badge>
          {!disabled && selectableFilteredIds.length > 0 && (
            <>
              <Button
                type='button'
                variant='outline'
                size='sm'
                className='h-8 px-2 text-xs'
                onClick={handleSelectAllFiltered}
              >
                {t('checkboxList.selectAll')}
              </Button>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                className='h-8 px-2 text-xs'
                onClick={handleClearFiltered}
              >
                {t('checkboxList.clearAll')}
              </Button>
            </>
          )}
        </div>
      </div>

      <ScrollArea className={cn('rounded-md border p-2', maxHeightClassName)}>
        {filteredItems.length === 0 ? (
          <div className='py-8 text-center text-sm text-muted-foreground'>
            {emptyText ?? t('checkboxList.empty')}
          </div>
        ) : (
          <div className='space-y-1'>
            {filteredItems.map((item) => {
              const isChecked = selectedSet.has(item.id)
              const isItemDisabled = disabled || Boolean(item.disabled)
              const checkboxId = `entity-check-${item.id}`
              return (
                <Label
                  key={item.id}
                  htmlFor={checkboxId}
                  className={cn(
                    'flex cursor-pointer items-start gap-2.5 rounded-md px-2.5 py-2 transition-colors hover:bg-muted/60',
                    isItemDisabled && 'cursor-not-allowed opacity-60'
                  )}
                >
                  <Checkbox
                    id={checkboxId}
                    checked={isChecked}
                    disabled={isItemDisabled}
                    onCheckedChange={(state) =>
                      toggleItem(item.id, Boolean(state))
                    }
                    className='mt-0.5'
                  />
                  <div className='grid min-w-0 flex-1 gap-0.5 leading-tight'>
                    <span className='truncate text-sm font-medium'>
                      {item.label}
                    </span>
                    {item.description && (
                      <span className='text-xs font-normal text-muted-foreground'>
                        {item.description}
                      </span>
                    )}
                  </div>
                </Label>
              )
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  )
}

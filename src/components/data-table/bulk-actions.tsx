import { type ReactNode, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import type { RowData } from '@tanstack/react-table'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import type { DataTableInstance } from './table'

interface DataTableBulkActionsProps<TData extends RowData> {
  table: DataTableInstance<TData>
  entityName?: string
  children?: ReactNode
}

export function DataTableBulkActions<TData extends RowData>({
  table,
  entityName,
  children,
}: DataTableBulkActionsProps<TData>) {
  const { t } = useTranslation('table')
  const selectedRows = table.getSelectedRowModel().rows
  const selectedCount = selectedRows.length

  useEffect(() => {
    if (selectedCount === 0) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        table.resetRowSelection()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedCount, table])

  if (selectedCount === 0) return null

  return (
    <div
      className={cn(
        'fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl',
        'transition-all duration-200 ease-out'
      )}
    >
      <div
        role='toolbar'
        aria-label={entityName}
        className='flex items-center gap-x-2 rounded-xl border bg-background/95 p-2 shadow-xl backdrop-blur-lg'
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type='button'
              variant='outline'
              size='icon'
              className='size-6 rounded-full'
              aria-label={t('bulkActions.clearSelection')}
              onClick={() => table.resetRowSelection()}
            >
              <X className='size-3.5' />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{t('bulkActions.clearSelectionHint')}</p>
          </TooltipContent>
        </Tooltip>

        <Separator orientation='vertical' className='h-5' />

        <div className='flex items-center gap-x-2 px-1 text-sm'>
          <Badge variant='secondary' className='rounded-md font-medium'>
            {t('pagination.selectedCount', { count: selectedCount })}
          </Badge>
        </div>

        {children && (
          <>
            <Separator orientation='vertical' className='h-5' />
            <div className='flex items-center gap-2'>{children}</div>
          </>
        )}
      </div>
    </div>
  )
}

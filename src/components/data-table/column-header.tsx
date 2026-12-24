import { useTranslation } from 'react-i18next'
import type { RowData } from '@tanstack/react-table'
import {
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  ChevronsUpDown,
  EyeOff,
  Maximize2,
  Pin,
  PinOff,
  RotateCcw,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { type DataTableColumn, useDataTableContext } from './table'

interface DataTableColumnHeaderProps<TData extends RowData, TValue> {
  column: DataTableColumn<TData, TValue>
  title: string
  className?: string
}

export function DataTableColumnHeader<TData extends RowData, TValue>({
  column,
  title,
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  const { t } = useTranslation('table')
  const dataTableContext = useDataTableContext()
  const canSort = column.getCanSort()
  const canPin = column.getCanPin()

  if (!canSort && !canPin) {
    return <div className={cn(className)}>{title}</div>
  }

  const sortDir = column.getIsSorted()
  const isPinned = column.getIsPinned()
  const defaultSort = dataTableContext?.defaultSorting?.[0]
  const isDefaultSorted = Boolean(
    defaultSort &&
    defaultSort.id === column.id &&
    (sortDir === 'desc') === defaultSort.desc
  )

  return (
    <div className={cn('flex min-w-0 items-center gap-1.5 pr-2', className)}>
      {canPin && isPinned && <Pin className='size-3.5 shrink-0 text-primary' />}
      <span
        data-slot='column-title'
        className='truncate text-xs font-semibold text-foreground select-none'
      >
        {title}
      </span>

      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            variant='ghost'
            size='icon'
            className='size-6 shrink-0 p-0 text-muted-foreground hover:bg-muted hover:text-foreground data-[state=open]:bg-accent data-[state=open]:text-foreground'
            title={t('column.columnOptionsAria', { title })}
            aria-label={t('column.columnOptionsAria', { title })}
          >
            {canSort ? (
              sortDir === 'desc' ? (
                <ArrowDown className='size-3.5 text-primary' />
              ) : sortDir === 'asc' ? (
                <ArrowUp className='size-3.5 text-primary' />
              ) : (
                <ChevronsUpDown className='size-3.5 opacity-60 hover:opacity-100' />
              )
            ) : (
              <ChevronsUpDown className='size-3.5 opacity-60 hover:opacity-100' />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='start'>
          {canSort && (
            <>
              <DropdownMenuItem onClick={() => column.toggleSorting(false)}>
                <ArrowUp className='mr-2 size-4 text-muted-foreground/70' />
                {t('column.asc')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => column.toggleSorting(true)}>
                <ArrowDown className='mr-2 size-4 text-muted-foreground/70' />
                {t('column.desc')}
              </DropdownMenuItem>
              {sortDir && !isDefaultSorted && (
                <DropdownMenuItem onClick={() => column.clearSorting()}>
                  <ChevronsUpDown className='mr-2 size-4 text-muted-foreground/70' />
                  {t('column.clearSort')}
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
            </>
          )}

          {column.getCanHide() && (
            <DropdownMenuItem onClick={() => column.toggleVisibility(false)}>
              <EyeOff className='mr-2 size-4 text-muted-foreground/70' />
              {t('column.hide')}
            </DropdownMenuItem>
          )}

          {canPin && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => column.pin('start')}>
                <ArrowLeft className='mr-2 size-4 text-muted-foreground/70' />
                {t('column.pinLeft')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => column.pin('end')}>
                <ArrowRight className='mr-2 size-4 text-muted-foreground/70' />
                {t('column.pinRight')}
              </DropdownMenuItem>
              {isPinned && (
                <DropdownMenuItem onClick={() => column.pin(false)}>
                  <PinOff className='mr-2 size-4 text-muted-foreground/70' />
                  {t('column.unpin')}
                </DropdownMenuItem>
              )}
            </>
          )}

          {dataTableContext && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => dataTableContext.autosizeColumn(column.id)}
              >
                <ArrowLeftRight className='mr-2 size-4 text-muted-foreground/70' />
                {t('column.autosize')}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => dataTableContext.autosizeAllColumns()}
              >
                <Maximize2 className='mr-2 size-4 text-muted-foreground/70' />
                {t('column.autosizeAll')}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => dataTableContext.resetColumnSizing()}
              >
                <RotateCcw className='mr-2 size-4 text-muted-foreground/70' />
                {t('toolbar.resetColumns')}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

import { useTranslation } from 'react-i18next'
import type { RowData } from '@tanstack/react-table'
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { PAGE_SIZES } from '@/constants/app'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { DataTableInstance } from './table'

interface DataTablePaginationProps<TData extends RowData> {
  table: DataTableInstance<TData>
}

export function DataTablePagination<TData extends RowData>({
  table,
}: DataTablePaginationProps<TData>) {
  const { t } = useTranslation('table')
  const { pageIndex, pageSize } = table.store.state.pagination
  const currentPage = pageIndex + 1
  const totalPages = Math.max(1, table.getPageCount())
  const canPrevious = table.getCanPreviousPage()
  const canNext = table.getCanNextPage()

  return (
    <div className='flex items-center justify-between bg-background px-2 py-2'>
      <div className='flex-1 text-xs text-muted-foreground'>
        {table.getFilteredSelectedRowModel().rows.length > 0 &&
          t('pagination.selectedCount', {
            count: table.getFilteredSelectedRowModel().rows.length,
          })}
      </div>
      <div className='flex items-center space-x-6 lg:space-x-8'>
        <div className='flex items-center space-x-2'>
          <p className='hidden text-sm font-medium md:block'>
            {t('pagination.rowsPerPage')}
          </p>
          <Select
            value={`${pageSize}`}
            onValueChange={(value) => {
              const size = Number(value)
              if (Number.isFinite(size) && size > 0) {
                table.setPageSize(size)
              }
            }}
          >
            <SelectTrigger className='h-8 w-20'>
              <SelectValue placeholder={`${pageSize}`} />
            </SelectTrigger>
            <SelectContent side='top'>
              {PAGE_SIZES.map((size) => (
                <SelectItem key={size} value={`${size}`}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className='flex items-center justify-center text-sm font-medium whitespace-nowrap'>
          {t('pagination.pageOf', { page: currentPage, totalPages })}
        </div>
        <div className='flex items-center space-x-2'>
          <Button
            variant='outline'
            className='hidden size-8 p-0 lg:flex'
            disabled={!canPrevious}
            onClick={() => table.firstPage()}
            aria-label={t('pagination.firstPage')}
          >
            <ChevronsLeft className='size-4' />
          </Button>
          <Button
            variant='outline'
            className='size-8 p-0'
            disabled={!canPrevious}
            onClick={() => table.previousPage()}
            aria-label={t('pagination.prevPage')}
          >
            <ChevronLeft className='size-4' />
          </Button>
          <Button
            variant='outline'
            className='size-8 p-0'
            disabled={!canNext}
            onClick={() => table.nextPage()}
            aria-label={t('pagination.nextPage')}
          >
            <ChevronRight className='size-4' />
          </Button>
          <Button
            variant='outline'
            className='hidden size-8 p-0 lg:flex'
            disabled={!canNext}
            onClick={() => table.lastPage()}
            aria-label={t('pagination.lastPage')}
          >
            <ChevronsRight className='size-4' />
          </Button>
        </div>
      </div>
    </div>
  )
}

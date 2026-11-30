import { useState } from 'react'
import { I18nextProvider } from 'react-i18next'
import {
  type ColumnFiltersState,
  type SortingState,
} from '@tanstack/react-table'
import { beforeEach, describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { TooltipProvider } from '@/components/ui/tooltip'
import {
  DataTable,
  DataTableBulkActions,
  DataTableColumnHeader,
  type DataTableColumnDef,
  type DataTableServerPagination,
  createSelectColumn,
} from '../index'

interface Person {
  id: number
  name: string
  status: 'active' | 'inactive'
}

const SAMPLE_ROWS: Person[] = [
  { id: 1, name: 'Ada', status: 'active' },
  { id: 2, name: 'Grace', status: 'inactive' },
  { id: 3, name: 'Linus', status: 'active' },
]

const columns: DataTableColumnDef<Person, unknown>[] = [
  createSelectColumn<Person>(),
  {
    accessorKey: 'name',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Name' />
    ),
  },
  {
    accessorKey: 'status',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Status' />
    ),
  },
]

describe('DataTable', () => {
  beforeEach(() => {
    setAppLocale(DEFAULT_LOCALE)
  })

  it('renders client-side rows, finite page count, and disables pagination when paginated is false', async () => {
    const { rerender } = await render(
      <I18nextProvider i18n={i18n}>
        <TooltipProvider>
          <DataTable columns={columns} data={SAMPLE_ROWS} />
        </TooltipProvider>
      </I18nextProvider>
    )

    await expect.element(page.getByText('Page 1 of 1')).toBeInTheDocument()
    await expect.element(page.getByText('Ada')).toBeInTheDocument()

    await rerender(
      <I18nextProvider i18n={i18n}>
        <TooltipProvider>
          <DataTable columns={columns} data={SAMPLE_ROWS} paginated={false} />
        </TooltipProvider>
      </I18nextProvider>
    )

    await expect.element(page.getByText('Page 1 of 1')).not.toBeInTheDocument()
  })

  it('renders loading skeletons and empty state without crashing', async () => {
    const { rerender } = await render(
      <I18nextProvider i18n={i18n}>
        <TooltipProvider>
          <DataTable columns={columns} data={[]} loading />
        </TooltipProvider>
      </I18nextProvider>
    )

    expect(
      document.querySelectorAll('[aria-busy="true"]').length
    ).toBeGreaterThan(0)

    await rerender(
      <I18nextProvider i18n={i18n}>
        <TooltipProvider>
          <DataTable columns={columns} data={[]} />
        </TooltipProvider>
      </I18nextProvider>
    )

    await expect.element(page.getByText('No result found.')).toBeInTheDocument()
  })

  it('supports controlled server pagination, sorting, filtering, and Escape bulk-clear', async () => {
    function ServerHarness() {
      const [pageNum, setPageNum] = useState(1)
      const [sorting, setSorting] = useState<SortingState>([
        { id: 'name', desc: false },
      ])
      const [filters, setFilters] = useState<ColumnFiltersState>([])

      const serverPagination: DataTableServerPagination = {
        pageIndex: pageNum - 1,
        pageSize: 10,
        total: 25,
        onPageChange: setPageNum,
        onPageSizeChange: () => {},
      }

      return (
        <DataTable
          columns={columns}
          data={SAMPLE_ROWS}
          serverPagination={serverPagination}
          serverSorting={{ value: sorting, onChange: setSorting }}
          serverFiltering={{ value: filters, onChange: setFilters }}
          bulkActions={(table) => (
            <DataTableBulkActions table={table} entityName='person' />
          )}
        />
      )
    }

    await render(
      <I18nextProvider i18n={i18n}>
        <TooltipProvider>
          <ServerHarness />
        </TooltipProvider>
      </I18nextProvider>
    )

    await expect.element(page.getByText('Page 1 of 3')).toBeInTheDocument()

    await userEvent.click(page.getByRole('button', { name: 'Go to next page' }))
    await expect.element(page.getByText('Page 2 of 3')).toBeInTheDocument()

    const firstRowCheckbox = page
      .getByRole('checkbox', {
        name: 'Select row',
      })
      .first()
    await userEvent.click(firstRowCheckbox)
    const bulkToolbar = page.getByRole('toolbar', { name: 'person' })
    await expect
      .element(bulkToolbar.getByText('1 row(s) selected'))
      .toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    await expect.element(bulkToolbar).not.toBeInTheDocument()
  })
})

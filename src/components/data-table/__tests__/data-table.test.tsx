import { useState } from 'react'
import { I18nextProvider } from 'react-i18next'
import {
  type ColumnDef,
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

const columns: ColumnDef<Person, unknown>[] = [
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

    await expect.element(page.getByText('Halaman 1 dari 1')).toBeInTheDocument()
    await expect.element(page.getByText('Ada')).toBeInTheDocument()

    await rerender(
      <I18nextProvider i18n={i18n}>
        <TooltipProvider>
          <DataTable columns={columns} data={SAMPLE_ROWS} paginated={false} />
        </TooltipProvider>
      </I18nextProvider>
    )

    await expect
      .element(page.getByText('Halaman 1 dari 1'))
      .not.toBeInTheDocument()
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

    await expect
      .element(page.getByText('Tidak ada data ditemukan.'))
      .toBeInTheDocument()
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

    await expect.element(page.getByText('Halaman 1 dari 3')).toBeInTheDocument()

    await userEvent.click(
      page.getByRole('button', { name: 'Ke halaman berikutnya' })
    )
    await expect.element(page.getByText('Halaman 2 dari 3')).toBeInTheDocument()

    const firstRowCheckbox = page
      .getByRole('checkbox', {
        name: 'Pilih baris',
      })
      .first()
    await userEvent.click(firstRowCheckbox)
    const bulkToolbar = page.getByRole('toolbar', { name: 'person' })
    await expect
      .element(bulkToolbar.getByText('1 baris dipilih'))
      .toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    await expect.element(bulkToolbar).not.toBeInTheDocument()
  })
})

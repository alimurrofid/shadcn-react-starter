import { useSyncExternalStore } from 'react'
import { I18nextProvider } from 'react-i18next'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import * as productsService from '@/api/services/products'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import { useAuthStore } from '@/stores/auth-store'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ProductsPage } from '../index'

vi.mock('@/api/services/products', () => ({
  listProducts: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
  bulkDeleteProducts: vi.fn(),
}))

let mockRouterSearch: Record<string, unknown> = {}
const routerSearchListeners = new Set<() => void>()

function updateMockRouterSearch(next: Record<string, unknown>) {
  mockRouterSearch = next
  for (const listener of routerSearchListeners) listener()
}

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    useNavigate:
      () =>
      (opts: {
        search?: (prev: Record<string, unknown>) => Record<string, unknown>
      }) => {
        if (typeof opts?.search === 'function') {
          updateMockRouterSearch(opts.search(mockRouterSearch))
        }
        return Promise.resolve()
      },
    useSearch: () =>
      useSyncExternalStore(
        (listener) => {
          routerSearchListeners.add(listener)
          return () => routerSearchListeners.delete(listener)
        },
        () => mockRouterSearch
      ),
  }
})

const sampleProduct = {
  m_products_id: 1,
  code: 'SKU-001',
  name: 'Indomie Goreng',
  brand: 'Indofood',
  category: 'Instant Food',
  unit: 'pcs',
  description: null,
  price: 3500,
  stock: 100,
  is_active: true,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: null,
}

function renderProducts() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={client}>
        <TooltipProvider>
          <ProductsPage />
        </TooltipProvider>
      </QueryClientProvider>
    </I18nextProvider>
  )
}

describe('ProductsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRouterSearch = {}
    setAppLocale(DEFAULT_LOCALE)
    useAuthStore.setState({
      permissions: [
        'products.view',
        'products.create',
        'products.update',
        'products.delete',
      ],
      isAuthenticated: true,
    })
  })

  it('renders product rows and supports creating a new product', async () => {
    vi.mocked(productsService.listProducts).mockResolvedValue({
      data: [sampleProduct],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    })
    vi.mocked(productsService.createProduct).mockResolvedValue({
      ...sampleProduct,
      m_products_id: 2,
      code: 'SKU-002',
      name: 'Aqua Botol 600ml',
    })

    await renderProducts()

    await expect.element(page.getByText('Indomie Goreng')).toBeInTheDocument()

    await userEvent.click(page.getByRole('button', { name: 'Add Product' }))
    await expect
      .element(page.getByRole('heading', { name: 'Add New Product' }))
      .toBeInTheDocument()

    await userEvent.fill(page.getByLabelText('SKU Code *'), 'SKU-002')
    await userEvent.fill(
      page.getByLabelText('Product Name *'),
      'Aqua Botol 600ml'
    )
    await userEvent.fill(page.getByLabelText('Brand *'), 'Aqua')
    await userEvent.fill(page.getByLabelText('Category *'), 'Beverages')
    await userEvent.fill(page.getByLabelText('Unit *'), 'pack')
    await userEvent.fill(page.getByLabelText('Price (IDR) *'), '4000')
    await userEvent.fill(page.getByLabelText('Stock *'), '50')

    await userEvent.click(page.getByRole('button', { name: 'Save' }))

    await vi.waitFor(() =>
      expect(productsService.createProduct).toHaveBeenCalledWith({
        code: 'SKU-002',
        name: 'Aqua Botol 600ml',
        brand: 'Aqua',
        category: 'Beverages',
        unit: 'pack',
        description: null,
        price: 4000,
        stock: 50,
        is_active: true,
      })
    )
  })

  it('opens delete confirmation dialog and calls deleteProduct', async () => {
    vi.mocked(productsService.listProducts).mockResolvedValue({
      data: [sampleProduct],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    })
    vi.mocked(productsService.deleteProduct).mockResolvedValue(undefined)

    await renderProducts()

    await expect.element(page.getByText('Indomie Goreng')).toBeInTheDocument()

    await userEvent.click(page.getByRole('button', { name: 'Delete' }))
    await expect
      .element(page.getByRole('heading', { name: 'Delete Product' }))
      .toBeInTheDocument()

    await userEvent.click(
      page.getByRole('alertdialog').getByRole('button', { name: 'Delete' })
    )

    await vi.waitFor(() =>
      expect(productsService.deleteProduct).toHaveBeenCalledWith(1)
    )
  })

  it('clears global search and filters on reset without crashing', async () => {
    mockRouterSearch = {
      search: 'Indo',
      filters: JSON.stringify([
        { id: 'name', value: { operator: 'contains', value: 'Indo' } },
      ]),
    }
    vi.mocked(productsService.listProducts).mockResolvedValue({
      data: [sampleProduct],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    })

    await renderProducts()
    await expect.element(page.getByText('Indomie Goreng')).toBeInTheDocument()

    await userEvent.click(page.getByRole('button', { name: 'Reset' }))

    await vi.waitFor(() => {
      expect(mockRouterSearch).toEqual({})
    })
    await vi.waitFor(() => {
      const calls = vi.mocked(productsService.listProducts).mock.calls
      const lastCall = calls[calls.length - 1]?.[0]
      expect(lastCall?.search).toBeUndefined()
      expect(lastCall?.filters).toBeUndefined()
    })
  })

  it('keeps the selected filter operator when chosen before a value is typed', async () => {
    vi.mocked(productsService.listProducts).mockResolvedValue({
      data: [sampleProduct],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    })

    await renderProducts()
    await expect.element(page.getByText('Indomie Goreng')).toBeInTheDocument()

    await userEvent.click(
      page.getByRole('button', { name: 'Filter operator' }).nth(1)
    )
    await userEvent.click(page.getByRole('menuitem', { name: /Equals/ }))
    expect(mockRouterSearch).toEqual({})

    await userEvent.fill(page.getByLabelText('Filter value').nth(1), 'Indo')

    await vi.waitFor(() => {
      const filters = JSON.parse(
        String(mockRouterSearch.filters ?? '[]')
      ) as Array<{ id: string; value: { operator: string; value: string } }>
      expect(filters).toEqual([
        {
          id: 'name',
          value: { operator: 'equals', value: 'Indo' },
        },
      ])
    })
  })

  it('hides updated_at column, renders visible actions header, and supports unit sorting', async () => {
    vi.mocked(productsService.listProducts).mockResolvedValue({
      data: [sampleProduct],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
    })

    await renderProducts()

    await expect.element(page.getByText('Indomie Goreng')).toBeInTheDocument()
    await expect.element(page.getByText('Updated At')).not.toBeInTheDocument()
    expect(document.querySelector('th[data-col-id="updated_at"]')).toBeNull()

    const actionsTh = document.querySelector(
      'thead tr:first-child th[data-col-id="actions"]'
    )
    expect(actionsTh?.textContent?.trim()).toBe('Actions')
    expect(actionsTh?.querySelector('.sr-only')).toBeNull()
    await expect
      .element(page.getByText('Actions', { exact: true }))
      .toBeVisible()

    const unitSortBtn = page.getByRole('button', {
      name: 'Column options for Unit',
    })
    expect(
      unitSortBtn.element().querySelector('.lucide-chevrons-up-down')
    ).not.toBeNull()

    await userEvent.click(unitSortBtn)
    await userEvent.click(page.getByRole('menuitem', { name: 'Asc' }))

    await vi.waitFor(() =>
      expect(productsService.listProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({ sort: 'unit', dir: 'asc' }),
        expect.anything()
      )
    )
    expect(
      unitSortBtn.element().querySelector('.lucide-arrow-up')
    ).not.toBeNull()

    await userEvent.click(unitSortBtn)
    await userEvent.click(page.getByRole('menuitem', { name: 'Desc' }))

    await vi.waitFor(() =>
      expect(productsService.listProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({ sort: 'unit', dir: 'desc' }),
        expect.anything()
      )
    )
    expect(
      unitSortBtn.element().querySelector('.lucide-arrow-down')
    ).not.toBeNull()
  })
})

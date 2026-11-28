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

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    useSearch: () => ({}),
  }
})

const sampleProduct = {
  m_products_id: 1,
  code: 'SKU-001',
  name: 'Indomie Goreng',
  brand: 'Indofood',
  category: 'Makanan Instan',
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
      name: 'Aqua 600ml',
    })

    await renderProducts()

    await expect.element(page.getByText('Indomie Goreng')).toBeInTheDocument()

    await userEvent.click(page.getByRole('button', { name: 'Tambah Produk' }))
    await expect
      .element(page.getByRole('heading', { name: 'Tambah Produk Baru' }))
      .toBeInTheDocument()

    await userEvent.fill(page.getByLabelText('Kode SKU *'), 'SKU-002')
    await userEvent.fill(page.getByLabelText('Nama Produk *'), 'Aqua 600ml')
    await userEvent.fill(page.getByLabelText('Harga (IDR) *'), '4000')
    await userEvent.fill(page.getByLabelText('Stok *'), '50')

    await userEvent.click(page.getByRole('button', { name: 'Simpan' }))

    await vi.waitFor(() =>
      expect(productsService.createProduct).toHaveBeenCalledWith({
        code: 'SKU-002',
        name: 'Aqua 600ml',
        brand: null,
        category: null,
        unit: null,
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

    await userEvent.click(page.getByRole('button', { name: 'Hapus' }))
    await expect
      .element(page.getByRole('heading', { name: 'Hapus Produk' }))
      .toBeInTheDocument()

    await userEvent.click(
      page.getByRole('alertdialog').getByRole('button', { name: 'Hapus' })
    )

    await vi.waitFor(() =>
      expect(productsService.deleteProduct).toHaveBeenCalledWith(1)
    )
  })
})

import { createFileRoute } from '@tanstack/react-router'
import { dataTableSearchSchema } from '@/validators/common'
import { requirePermission } from '@/lib/route-guards'
import { ProductsPage } from '@/features/products'

export const Route = createFileRoute('/_authenticated/products/')({
  validateSearch: dataTableSearchSchema,
  beforeLoad: () => requirePermission('products.view'),
  component: ProductsPage,
})

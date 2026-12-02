import { useTranslation } from 'react-i18next'
import type {
  CreateProductRequest,
  Product,
  UpdateProductRequest,
} from '@/types/api'
import { queryKeys } from '@/api/query-keys'
import {
  bulkDeleteProducts,
  createProduct,
  deleteProduct,
  updateProduct,
} from '@/api/services/products'
import { useResourceMutations } from '@/hooks/use-resource-mutations'

export function useProductMutations() {
  const { t } = useTranslation('products')

  return useResourceMutations<
    Product,
    CreateProductRequest,
    UpdateProductRequest
  >({
    create: createProduct,
    update: updateProduct,
    remove: deleteProduct,
    bulkRemove: bulkDeleteProducts,
    invalidateKeys: [queryKeys.products.all, queryKeys.dashboard.summary],
    messages: {
      created: t('toast.created'),
      updated: t('toast.updated'),
      deleted: t('toast.deleted'),
      bulkDeleted: (count) => t('toast.bulkDeleted', { count }),
    },
  })
}

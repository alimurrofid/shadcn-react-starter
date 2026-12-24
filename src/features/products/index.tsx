import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import type { Product } from '@/types/api'
import type { FormDialogMode } from '@/types/ui'
import { queryKeys } from '@/api/query-keys'
import { listProducts } from '@/api/services/products'
import { useAuthStore } from '@/stores/auth-store'
import { getErrorMessage } from '@/lib/error-message'
import {
  useBulkDeleteResource,
  useDeleteResource,
} from '@/hooks/use-delete-resource'
import {
  createServerPagination,
  useServerDataTable,
} from '@/hooks/use-server-data-table'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import {
  DataTable,
  DataTableBulkActions,
  DataTableToolbar,
} from '@/components/data-table'
import { ResourceListPage } from '@/components/resource-list/resource-list-page'
import { ProductFormDialog } from './components/product-form-dialog'
import { createProductColumns } from './data/columns'
import { useProductMutations } from './hooks/use-product-mutations'

const PRODUCT_SORT_FIELDS = [
  'code',
  'name',
  'brand',
  'category',
  'unit',
  'price',
  'stock',
  'is_active',
  'created_at',
] as const

export function ProductsPage() {
  const { t } = useTranslation(['products', 'errors', 'common'])
  const mutations = useProductMutations()
  const canView = useAuthStore((state) => state.hasPermission('products.view'))
  const canCreate = useAuthStore((state) =>
    state.hasPermission('products.create')
  )
  const canUpdate = useAuthStore((state) =>
    state.hasPermission('products.update')
  )
  const canDelete = useAuthStore((state) =>
    state.hasPermission('products.delete')
  )

  const {
    state,
    query,
    setPage,
    setPageSize,
    serverSorting,
    serverFiltering,
    serverGlobalFilter,
  } = useServerDataTable({
    defaultSort: 'created_at',
    defaultDir: 'desc',
    allowedSorts: PRODUCT_SORT_FIELDS,
    columnTypes: {
      price: 'number',
      stock: 'number',
      is_active: 'boolean',
    },
  })

  const { data, error, isError, isFetching, isPending, refetch } = useQuery({
    queryKey: queryKeys.products.list(query),
    queryFn: ({ signal }) => listProducts(query, signal),
    enabled: canView,
    placeholderData: keepPreviousData,
  })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<FormDialogMode>('create')
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)

  const products = data?.data ?? []
  const total = data?.meta.total ?? 0
  const hasData = Boolean(data)

  const clampPageAfterDelete = (deletedCount: number) => {
    if (
      products.length > 0 &&
      deletedCount >= products.length &&
      state.page > 1
    ) {
      setPage(state.page - 1)
    }
  }

  const deleteState = useDeleteResource<Product, number>({
    mutation: mutations.remove,
    getTargetId: (product) => product.m_products_id,
    onDeleted: clampPageAfterDelete,
  })

  const bulkDelete = useBulkDeleteResource<number>({
    mutation: mutations.bulkRemove,
    validate: (ids) =>
      ids.length > 100 ? t('products:confirm.maxBulkLimit') : null,
    onDeleted: clampPageAfterDelete,
  })

  const serverPagination = useMemo(
    () => createServerPagination(state, total, setPage, setPageSize),
    [setPage, setPageSize, state, total]
  )

  const columns = useMemo(
    () =>
      createProductColumns({
        t,
        canUpdate,
        canDelete,
        onView: (product) => {
          setFormMode('view')
          setSelectedProduct(product)
          setFormOpen(true)
        },
        onEdit: (product) => {
          setFormMode('edit')
          setSelectedProduct(product)
          setFormOpen(true)
        },
        onDelete: (product) => deleteState.open(product),
      }),
    [canDelete, canUpdate, deleteState, t]
  )

  return (
    <ResourceListPage
      title={t('products:title')}
      description={t('products:description')}
      actions={
        canCreate ? (
          <Button
            type='button'
            size='sm'
            onClick={() => {
              setFormMode('create')
              setSelectedProduct(null)
              setFormOpen(true)
            }}
          >
            <Plus className='mr-2 size-4' />
            {t('products:actions.add')}
          </Button>
        ) : null
      }
      canView={canView}
      noPermissionMessage={t('errors:access.unauthorizedDescription')}
      isError={isError}
      hasData={hasData}
      errorTitle={t('errors:access.errorTitle')}
      errorDescription={getErrorMessage(
        error,
        t('errors:access.errorDescription')
      )}
      retryLabel={t('common:actions.retry')}
      isFetching={isFetching}
      onRetry={() => void refetch()}
      dialogs={
        <>
          <ProductFormDialog
            open={formOpen}
            onOpenChange={setFormOpen}
            mode={formMode}
            product={selectedProduct}
            mutations={mutations}
          />

          <ConfirmDialog
            open={deleteState.target !== null}
            onOpenChange={(open) => {
              if (!open) deleteState.close()
            }}
            title={t('products:confirm.deleteTitle')}
            desc={t('products:confirm.deleteDesc', {
              name: deleteState.target?.name ?? '',
            })}
            confirmText={t('common:actions.delete')}
            destructive
            isLoading={deleteState.isPending}
            handleConfirm={() => void deleteState.confirm()}
          />

          <ConfirmDialog
            open={bulkDelete.count > 0}
            onOpenChange={(open) => {
              if (!open) bulkDelete.close()
            }}
            title={t('products:confirm.bulkDeleteTitle')}
            desc={t('products:confirm.bulkDeleteDesc', {
              count: bulkDelete.count,
            })}
            confirmText={t('common:actions.bulkDelete')}
            destructive
            isLoading={bulkDelete.isPending}
            handleConfirm={() => void bulkDelete.confirm()}
          />
        </>
      }
    >
      <DataTable
        columns={columns}
        data={products}
        loading={isPending}
        fetching={isFetching && !isPending}
        serverPagination={serverPagination}
        serverSorting={serverSorting}
        serverFiltering={serverFiltering}
        serverGlobalFilter={serverGlobalFilter}
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            searchPlaceholder={t('products:filters.searchPlaceholder')}
          />
        )}
        bulkActions={(table) => {
          if (!canDelete) return null
          const selectedRows = table.getSelectedRowModel().rows
          return (
            <DataTableBulkActions table={table} entityName='products'>
              <Button
                type='button'
                variant='destructive'
                size='sm'
                onClick={() =>
                  bulkDelete.open(
                    table,
                    selectedRows.map((row) => row.original.m_products_id)
                  )
                }
              >
                <Trash2 className='mr-2 size-4' />
                {t('products:actions.bulkDelete', {
                  count: selectedRows.length,
                })}
              </Button>
            </DataTableBulkActions>
          )
        }}
      />
    </ResourceListPage>
  )
}

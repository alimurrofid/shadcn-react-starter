import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { Table } from '@tanstack/react-table'
import { AlertTriangle, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Product } from '@/types/api'
import type { FormDialogMode } from '@/types/ui'
import { getErrorMessage } from '@/api/errors'
import { queryKeys } from '@/api/query-keys'
import {
  bulkDeleteProducts,
  deleteProduct,
  listProducts,
} from '@/api/services/products'
import { useAuthStore } from '@/stores/auth-store'
import {
  createServerPagination,
  useServerDataTable,
} from '@/hooks/use-server-data-table'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ConfirmDialog } from '@/components/confirm-dialog'
import {
  DataTable,
  DataTableBulkActions,
  DataTableToolbar,
} from '@/components/data-table'
import { BasicPage } from '@/components/global-layout/basic-page'
import { Main } from '@/components/layout/main'
import { ProductFormDialog } from './components/product-form-dialog'
import { createProductColumns } from './data/columns'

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
  const queryClient = useQueryClient()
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
    queryFn: () => listProducts(query),
    enabled: canView,
    placeholderData: keepPreviousData,
  })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<FormDialogMode>('create')
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [bulkDeleteIds, setBulkDeleteIds] = useState<number[]>([])
  const [bulkDeleteTable, setBulkDeleteTable] = useState<Table<Product> | null>(
    null
  )
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false)

  const products = data?.data ?? []
  const total = data?.meta.total ?? 0
  const hasData = Boolean(data)

  const serverPagination = useMemo(
    () => createServerPagination(state, total, setPage, setPageSize),
    [setPage, setPageSize, state, total]
  )

  const invalidateProducts = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary }),
    ])
  }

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
        onDelete: (product) => setDeleteTarget(product),
      }),
    [canDelete, canUpdate, t]
  )

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteLoading) return
    setDeleteLoading(true)
    try {
      await deleteProduct(deleteTarget.m_products_id)
      toast.success(t('products:toast.deleted'))
      setDeleteTarget(null)
      await invalidateProducts()
    } catch (err) {
      toast.error(getErrorMessage(err, t('common:toast.errorGeneric')))
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleConfirmBulkDelete = async () => {
    if (bulkDeleteIds.length === 0 || bulkDeleteLoading) return
    setBulkDeleteLoading(true)
    try {
      const result = await bulkDeleteProducts(bulkDeleteIds)
      toast.success(t('products:toast.bulkDeleted', { count: result.deleted }))
      setBulkDeleteIds([])
      bulkDeleteTable?.resetRowSelection()
      setBulkDeleteTable(null)
      await invalidateProducts()
    } catch (err) {
      toast.error(getErrorMessage(err, t('common:toast.errorGeneric')))
    } finally {
      setBulkDeleteLoading(false)
    }
  }

  return (
    <Main>
      <BasicPage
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
      >
        {!canView ? (
          <Card>
            <CardContent className='flex flex-col items-center justify-center gap-2 py-12 text-center'>
              <AlertTriangle className='size-10 text-muted-foreground' />
              <p className='font-medium'>
                {t('errors:access.unauthorizedTitle')}
              </p>
              <p className='text-sm text-muted-foreground'>
                {t('errors:access.unauthorizedDescription')}
              </p>
            </CardContent>
          </Card>
        ) : isError && !hasData ? (
          <Card className='border-destructive/40'>
            <CardHeader>
              <CardTitle className='flex items-center gap-2 text-destructive'>
                <AlertTriangle className='size-5' />
                {t('errors:access.errorTitle')}
              </CardTitle>
              <CardDescription>
                {getErrorMessage(error, t('errors:access.errorDescription'))}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                type='button'
                variant='outline'
                disabled={isFetching}
                onClick={() => void refetch()}
              >
                <RefreshCw
                  className={`mr-2 size-4 ${isFetching ? 'animate-spin' : ''}`}
                />
                {t('common:actions.retry')}
              </Button>
            </CardContent>
          </Card>
        ) : (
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
                    onClick={() => {
                      setBulkDeleteIds(
                        selectedRows.map((row) => row.original.m_products_id)
                      )
                      setBulkDeleteTable(table)
                    }}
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
        )}

        <ProductFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          mode={formMode}
          product={selectedProduct}
          onSaved={invalidateProducts}
        />

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          title={t('products:confirm.deleteTitle')}
          desc={t('products:confirm.deleteDesc', {
            name: deleteTarget?.name ?? '',
          })}
          confirmText={t('common:actions.delete')}
          destructive
          isLoading={deleteLoading}
          handleConfirm={() => void handleConfirmDelete()}
        />

        <ConfirmDialog
          open={bulkDeleteIds.length > 0}
          onOpenChange={(open) => {
            if (!open) setBulkDeleteIds([])
          }}
          title={t('products:confirm.bulkDeleteTitle')}
          desc={t('products:confirm.bulkDeleteDesc', {
            count: bulkDeleteIds.length,
          })}
          confirmText={t('common:actions.bulkDelete')}
          destructive
          isLoading={bulkDeleteLoading}
          handleConfirm={() => void handleConfirmBulkDelete()}
        />
      </BasicPage>
    </Main>
  )
}

import { type FormEvent, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type {
  CreateProductRequest,
  Product,
  UpdateProductRequest,
} from '@/types/api'
import type { FormDialogMode } from '@/types/ui'
import {
  type ProductFormValues,
  createProductFormSchema,
  toProductFormValues,
  toProductPayload,
} from '@/validators/product'
import { focusFirstInvalidField } from '@/lib/focus'
import { applyFormApiError } from '@/lib/form-errors'
import { handleServerError } from '@/lib/handle-server-error'
import type { ResourceMutations } from '@/hooks/use-resource-mutations'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { FormDialog } from '@/components/form-dialog'

interface ProductFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: FormDialogMode
  product?: Product | null
  mutations: ResourceMutations<
    Product,
    CreateProductRequest,
    UpdateProductRequest,
    number
  >
}

export function ProductFormDialog({
  open,
  onOpenChange,
  mode,
  product,
  mutations,
}: ProductFormDialogProps) {
  const { t } = useTranslation(['products', 'common'])
  const isView = mode === 'view'

  const schema = useMemo(() => createProductFormSchema(t), [t])

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(schema),
    defaultValues: toProductFormValues(mode === 'create' ? null : product),
  })

  useEffect(() => {
    if (!open) return
    form.reset(toProductFormValues(mode === 'create' ? null : product))
    form.clearErrors()
  }, [form, mode, open, product])

  const { isSubmitting } = form.formState
  const isMutating = mutations.create.isPending || mutations.update.isPending
  const disabled = isView || isSubmitting || isMutating

  const title =
    mode === 'create'
      ? t('products:form.createTitle')
      : mode === 'edit'
        ? t('products:form.editTitle')
        : t('products:form.detailTitle')

  const description =
    mode === 'create'
      ? t('products:form.createDesc')
      : mode === 'edit'
        ? t('products:form.editDesc')
        : undefined

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    if (isView) {
      event.preventDefault()
      return
    }

    const formElement = event.currentTarget
    void form.handleSubmit(
      async (values) => {
        try {
          const payload = toProductPayload(values, t)
          if (mode === 'create') {
            await mutations.create.mutateAsync(payload)
          } else {
            if (!product) return
            await mutations.update.mutateAsync({
              id: product.m_products_id,
              payload,
            })
          }
          onOpenChange(false)
        } catch (error) {
          const mapped = applyFormApiError(error, form)
          if (mapped) {
            requestAnimationFrame(() => focusFirstInvalidField(formElement))
            return
          }
          handleServerError(error)
        }
      },
      () => {
        requestAnimationFrame(() => focusFirstInvalidField(formElement))
      }
    )(event)
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      formId='product-form'
      submitting={isSubmitting || isMutating}
      readOnly={isView}
      size='lg'
    >
      <Form {...form}>
        <form
          id='product-form'
          noValidate
          onSubmit={handleFormSubmit}
          className='grid gap-4 md:grid-cols-2'
        >
          <FormField
            control={form.control}
            name='code'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('products:form.codeLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('products:form.codePlaceholder')}
                    disabled={disabled}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='name'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('products:form.nameLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('products:form.namePlaceholder')}
                    disabled={disabled}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='brand'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('products:form.brandLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('products:form.brandPlaceholder')}
                    disabled={disabled}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='category'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('products:form.categoryLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('products:form.categoryPlaceholder')}
                    disabled={disabled}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='unit'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('products:form.unitLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('products:form.unitPlaceholder')}
                    disabled={disabled}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className='grid grid-cols-2 gap-3'>
            <FormField
              control={form.control}
              name='price'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('products:form.priceLabel')}{' '}
                    <span className='text-destructive'>*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={0}
                      disabled={disabled}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='stock'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('products:form.stockLabel')}{' '}
                    <span className='text-destructive'>*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={0}
                      disabled={disabled}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name='description'
            render={({ field }) => (
              <FormItem className='md:col-span-2'>
                <FormLabel>{t('products:form.descriptionLabel')}</FormLabel>
                <FormControl>
                  <Textarea
                    rows={3}
                    placeholder={t('products:form.descriptionPlaceholder')}
                    disabled={disabled}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='is_active'
            render={({ field }) => (
              <FormItem className='flex items-center justify-between rounded-lg border p-3 md:col-span-2'>
                <div className='space-y-0.5'>
                  <FormLabel>{t('products:form.isActiveLabel')}</FormLabel>
                  <FormDescription>
                    {t('products:form.isActiveDesc')}
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={disabled}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        </form>
      </Form>
    </FormDialog>
  )
}

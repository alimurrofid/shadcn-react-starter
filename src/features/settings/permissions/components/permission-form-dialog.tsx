import { type FormEvent, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type {
  CreatePermissionRequest,
  Permission,
  UpdatePermissionRequest,
} from '@/types/api'
import type { FormDialogMode } from '@/types/ui'
import {
  type PermissionFormValues,
  createPermissionFormSchema,
  toCreatePermissionPayload,
  toPermissionFormValues,
  toUpdatePermissionPayload,
} from '@/validators/permission'
import { getErrorMessage } from '@/lib/error-message'
import { focusFirstInvalidField } from '@/lib/focus'
import { applyFormApiError } from '@/lib/form-errors'
import type { ResourceMutations } from '@/hooks/use-resource-mutations'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { FormDialog } from '@/components/form-dialog'

interface PermissionFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: FormDialogMode
  permission?: Permission | null
  mutations: ResourceMutations<
    Permission,
    CreatePermissionRequest,
    UpdatePermissionRequest,
    number
  >
}

export function PermissionFormDialog({
  open,
  onOpenChange,
  mode,
  permission,
  mutations,
}: PermissionFormDialogProps) {
  const { t } = useTranslation('settings')
  const isView = mode === 'view'

  const form = useForm<PermissionFormValues>({
    resolver: zodResolver(createPermissionFormSchema(t)),
    defaultValues: toPermissionFormValues(permission),
  })

  const { isSubmitting } = form.formState
  const generalError = form.formState.errors.root?.message ?? ''
  const isMutating = mutations.create.isPending || mutations.update.isPending
  const disabled = isView || isSubmitting || isMutating

  useEffect(() => {
    if (!open) return
    form.reset(toPermissionFormValues(mode === 'create' ? null : permission))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, mode, open, permission?.m_permissions_id])

  const title =
    mode === 'create'
      ? t('permissions.createTitle')
      : mode === 'edit'
        ? t('permissions.editTitle')
        : t('permissions.detailTitle')

  const description = isView
    ? t('permissions.formDescriptionView')
    : t('permissions.formDescriptionEdit')

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    if (isView) {
      event.preventDefault()
      return
    }

    const formElement = event.currentTarget
    form.clearErrors('root')
    void form.handleSubmit(
      async (values) => {
        try {
          if (mode === 'create') {
            await mutations.create.mutateAsync(
              toCreatePermissionPayload(values, t)
            )
          } else {
            if (!permission) {
              form.setError('root', {
                type: 'server',
                message: t('permissions.toast.missingTarget'),
              })
              return
            }
            await mutations.update.mutateAsync({
              id: permission.m_permissions_id,
              payload: toUpdatePermissionPayload(values, t),
            })
          }
          onOpenChange(false)
        } catch (err) {
          const mapped = applyFormApiError(err, form)
          if (mapped) {
            requestAnimationFrame(() => focusFirstInvalidField(formElement))
            return
          }
          form.setError('root', {
            type: 'server',
            message: getErrorMessage(err, t('permissions.toast.saveError')),
          })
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
      formId='permission-form'
      submitLabel={
        mode === 'create'
          ? t('permissions.form.saveCreate')
          : t('permissions.form.saveEdit')
      }
      submitting={isSubmitting || isMutating}
      readOnly={isView}
      size='md'
    >
      <Form {...form}>
        <form
          id='permission-form'
          noValidate
          onSubmit={handleFormSubmit}
          className='grid gap-4 sm:grid-cols-2'
        >
          {generalError && (
            <div
              role='alert'
              className='rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive sm:col-span-2'
            >
              {generalError}
            </div>
          )}

          <FormField
            control={form.control}
            name='code'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('permissions.form.codeLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('permissions.form.codePlaceholder')}
                    disabled={disabled || mode === 'edit'}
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
                  {t('permissions.form.nameLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('permissions.form.namePlaceholder')}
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
            name='group_name'
            render={({ field }) => (
              <FormItem className='sm:col-span-2'>
                <FormLabel>
                  {t('permissions.form.groupNameLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('permissions.form.groupNamePlaceholder')}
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
            name='description'
            render={({ field }) => (
              <FormItem className='sm:col-span-2'>
                <FormLabel>{t('permissions.form.descriptionLabel')}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('permissions.form.descriptionPlaceholder')}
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
              <FormItem className='flex flex-row items-center gap-3 pt-1 sm:col-span-2'>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={disabled}
                  />
                </FormControl>
                <FormLabel className='cursor-pointer text-sm font-medium'>
                  {field.value
                    ? t('permissions.form.activeText')
                    : t('permissions.form.inactiveText')}
                </FormLabel>
              </FormItem>
            )}
          />
        </form>
      </Form>
    </FormDialog>
  )
}

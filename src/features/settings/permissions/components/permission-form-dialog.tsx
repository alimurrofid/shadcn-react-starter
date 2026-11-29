import { type FormEvent, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import type { Permission } from '@/types/api'
import type { FormDialogMode } from '@/types/ui'
import { getErrorMessage } from '@/api/errors'
import { createPermission, updatePermission } from '@/api/services/permissions'
import {
  type PermissionFormValues,
  createPermissionFormSchema,
  toCreatePermissionPayload,
  toPermissionFormValues,
  toUpdatePermissionPayload,
} from '@/validators/permission'
import { focusFirstInvalidField } from '@/lib/focus'
import { applyFormApiError } from '@/lib/form-errors'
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
  onSaved: () => Promise<void> | void
}

export function PermissionFormDialog({
  open,
  onOpenChange,
  mode,
  permission,
  onSaved,
}: PermissionFormDialogProps) {
  const { t, i18n } = useTranslation('settings')
  const isView = mode === 'view'

  const form = useForm<PermissionFormValues>({
    resolver: zodResolver(createPermissionFormSchema()),
    defaultValues: toPermissionFormValues(permission),
  })

  const { isSubmitting } = form.formState
  const generalError = form.formState.errors.root?.message ?? ''
  const disabled = isView || isSubmitting

  useEffect(() => {
    if (!open) return
    form.reset(toPermissionFormValues(mode === 'create' ? null : permission))
  }, [form, i18n.language, mode, open, permission])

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
            await createPermission(toCreatePermissionPayload(values))
            toast.success(t('permissions.toast.created'))
          } else {
            if (!permission) {
              form.setError('root', {
                type: 'server',
                message: t('permissions.toast.missingTarget'),
              })
              return
            }
            await updatePermission(
              permission.m_permissions_id,
              toUpdatePermissionPayload(values)
            )
            toast.success(t('permissions.toast.updated'))
          }
          await onSaved()
          onOpenChange(false)
        } catch (err) {
          const mapped = applyFormApiError(err, form.setError)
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
      submitting={isSubmitting}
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

import { type FormEvent, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import type { Role } from '@/types/api'
import type { FormDialogMode } from '@/types/ui'
import { getErrorMessage } from '@/api/errors'
import { createRole, updateRole } from '@/api/services/roles'
import {
  type RoleFormValues,
  createRoleFormSchema,
  toCreateRolePayload,
  toRoleFormValues,
  toUpdateRolePayload,
} from '@/validators/role'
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

interface RoleFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: FormDialogMode
  role?: Role | null
  onSaved: () => Promise<void> | void
}

export function RoleFormDialog({
  open,
  onOpenChange,
  mode,
  role,
  onSaved,
}: RoleFormDialogProps) {
  const { t, i18n } = useTranslation('settings')
  const isView = mode === 'view'

  const form = useForm<RoleFormValues>({
    resolver: zodResolver(createRoleFormSchema()),
    defaultValues: toRoleFormValues(role),
  })

  const { isSubmitting } = form.formState
  const generalError = form.formState.errors.root?.message ?? ''
  const disabled = isView || isSubmitting

  useEffect(() => {
    if (!open) return
    form.reset(toRoleFormValues(mode === 'create' ? null : role))
  }, [form, i18n.language, mode, open, role])

  const title =
    mode === 'create'
      ? t('roles.createTitle')
      : mode === 'edit'
        ? t('roles.editTitle')
        : t('roles.detailTitle')

  const description = isView
    ? t('roles.formDescriptionView')
    : t('roles.formDescriptionEdit')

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
            await createRole(toCreateRolePayload(values))
            toast.success(t('roles.toast.created'))
          } else {
            if (!role) {
              form.setError('root', {
                type: 'server',
                message: t('roles.toast.missingTarget'),
              })
              return
            }
            await updateRole(role.m_roles_id, toUpdateRolePayload(values))
            toast.success(t('roles.toast.updated'))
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
            message: getErrorMessage(err, t('roles.toast.saveError')),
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
      formId='role-form'
      submitLabel={
        mode === 'create'
          ? t('roles.form.saveCreate')
          : t('roles.form.saveEdit')
      }
      submitting={isSubmitting}
      readOnly={isView}
      size='md'
    >
      <Form {...form}>
        <form
          id='role-form'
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
                  {t('roles.form.codeLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('roles.form.codePlaceholder')}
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
                  {t('roles.form.nameLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('roles.form.namePlaceholder')}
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
                <FormLabel>{t('roles.form.descriptionLabel')}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('roles.form.descriptionPlaceholder')}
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
                    ? t('roles.form.activeText')
                    : t('roles.form.inactiveText')}
                </FormLabel>
              </FormItem>
            )}
          />
        </form>
      </Form>
    </FormDialog>
  )
}

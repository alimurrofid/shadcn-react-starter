import { type FormEvent, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Save } from 'lucide-react'
import { toast } from 'sonner'
import type {
  CreateUserRequest,
  UpdateUserRequest,
  User,
  UserDetail,
} from '@/types/api'
import { useAuthStore } from '@/stores/auth-store'
import {
  type UserFormValues,
  createUserFormSchema,
  toCreateUserPayload,
  toUpdateUserPayload,
  toUserFormValues,
} from '@/validators/user'
import { getErrorMessage } from '@/lib/error-message'
import { focusFirstInvalidField } from '@/lib/focus'
import { applyFormApiError } from '@/lib/form-errors'
import type { ResourceMutations } from '@/hooks/use-resource-mutations'
import { Button } from '@/components/ui/button'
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
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { PasswordInput } from '@/components/password-input'

interface UserFormProps {
  mode: 'create' | 'edit'
  user?: User | null
  mutations: ResourceMutations<
    UserDetail,
    CreateUserRequest,
    UpdateUserRequest,
    number
  >
  onSaved: (userId: number) => Promise<void> | void
  onCancel: () => void
}

export function UserForm({
  mode,
  user,
  mutations,
  onSaved,
  onCancel,
}: UserFormProps) {
  const { t } = useTranslation(['settings', 'common'])
  const currentUserId = useAuthStore((state) => state.user?.m_users_id)
  const isSelf =
    currentUserId !== undefined && user?.m_users_id === currentUserId

  const form = useForm<UserFormValues>({
    resolver: zodResolver(createUserFormSchema(t, mode)),
    defaultValues: toUserFormValues(user),
  })

  const { isSubmitting } = form.formState
  const isMutating = mutations.create.isPending || mutations.update.isPending
  const generalError = form.formState.errors.root?.message ?? ''

  useEffect(() => {
    form.reset(toUserFormValues(mode === 'create' ? null : user))
    // Reset only when the target record changes, not on background refetch
    // or locale switch, to avoid wiping unsaved input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, mode, user?.m_users_id])

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    const formElement = event.currentTarget
    form.clearErrors('root')
    void form.handleSubmit(
      async (values) => {
        try {
          if (mode === 'create') {
            const created = await mutations.create.mutateAsync(
              toCreateUserPayload(values, t)
            )
            toast.success(t('settings:users.toast.created'))
            await onSaved(created.m_users_id)
          } else {
            if (!user) {
              form.setError('root', {
                type: 'server',
                message: t('settings:users.toast.missingTarget'),
              })
              return
            }
            const updated = await mutations.update.mutateAsync({
              id: user.m_users_id,
              payload: toUpdateUserPayload(values, t),
            })
            toast.success(t('settings:users.toast.updated'))
            await onSaved(updated.m_users_id)
          }
        } catch (err) {
          const mapped = applyFormApiError(err, form)
          if (mapped) {
            requestAnimationFrame(() => focusFirstInvalidField(formElement))
            return
          }
          form.setError('root', {
            type: 'server',
            message: getErrorMessage(err, t('settings:users.toast.saveError')),
          })
        }
      },
      () => {
        requestAnimationFrame(() => focusFirstInvalidField(formElement))
      }
    )(event)
  }

  return (
    <Form {...form}>
      <form className='grid gap-5' noValidate onSubmit={handleFormSubmit}>
        {generalError && (
          <div
            role='alert'
            className='rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive'
          >
            {generalError}
          </div>
        )}

        <div className='grid gap-4 md:grid-cols-2'>
          <FormField
            control={form.control}
            name='name'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('settings:users.form.nameLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('settings:users.form.namePlaceholder')}
                    disabled={isSubmitting || isMutating}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='username'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('settings:users.form.usernameLabel')}{' '}
                  <span className='text-destructive'>*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('settings:users.form.usernamePlaceholder')}
                    disabled={isSubmitting || isMutating}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='email'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('settings:users.form.emailLabel')}</FormLabel>
                <FormControl>
                  <Input
                    type='email'
                    placeholder={t('settings:users.form.emailPlaceholder')}
                    disabled={isSubmitting || isMutating}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='phone'
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('settings:users.form.phoneLabel')}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('settings:users.form.phonePlaceholder')}
                    disabled={isSubmitting || isMutating}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='address'
            render={({ field }) => (
              <FormItem className='md:col-span-2'>
                <FormLabel>{t('settings:users.form.addressLabel')}</FormLabel>
                <FormControl>
                  <Textarea
                    rows={3}
                    placeholder={t('settings:users.form.addressPlaceholder')}
                    disabled={isSubmitting || isMutating}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='password'
            render={({ field }) => (
              <FormItem className='md:col-span-2'>
                <FormLabel>
                  {mode === 'create'
                    ? t('settings:users.form.passwordCreateLabel')
                    : t('settings:users.form.passwordEditLabel')}{' '}
                  {mode === 'create' && (
                    <span className='text-destructive'>*</span>
                  )}
                </FormLabel>
                <FormControl>
                  <PasswordInput
                    autoComplete='new-password'
                    disabled={isSubmitting || isMutating}
                    placeholder={
                      mode === 'create'
                        ? t('settings:users.form.passwordPlaceholderCreate')
                        : t('settings:users.form.passwordHintEdit')
                    }
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  {mode === 'create'
                    ? t('settings:users.form.passwordDescCreate')
                    : t('settings:users.form.passwordDescEdit')}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='is_active'
            render={({ field }) => (
              <FormItem className='flex flex-row items-center gap-3 pt-1 md:col-span-2'>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={isSelf || isSubmitting || isMutating}
                  />
                </FormControl>
                <FormLabel className='cursor-pointer text-sm font-medium'>
                  {field.value
                    ? t('settings:users.form.accountActive')
                    : t('settings:users.form.accountInactive')}
                </FormLabel>
              </FormItem>
            )}
          />
        </div>

        <div className='flex justify-end gap-3 border-t pt-4'>
          <Button
            type='button'
            variant='outline'
            disabled={isSubmitting || isMutating}
            onClick={onCancel}
          >
            {t('common:actions.cancel')}
          </Button>
          <Button type='submit' disabled={isSubmitting || isMutating}>
            {isSubmitting ? (
              <Spinner className='mr-2' />
            ) : (
              <Save className='mr-2 size-4' />
            )}
            {mode === 'create'
              ? t('settings:users.form.saveCreate')
              : t('settings:users.form.saveEdit')}
          </Button>
        </div>
      </form>
    </Form>
  )
}

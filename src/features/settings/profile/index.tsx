import { type FormEvent, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { KeyRound, UserCheck } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage } from '@/api/errors'
import { changePassword, updateProfile } from '@/api/services/auth'
import { useAuthStore } from '@/stores/auth-store'
import {
  type PasswordFormValues,
  type ProfileFormValues,
  createPasswordSchema,
  createProfileFormSchema,
  toProfileFormValues,
  toProfilePayload,
} from '@/validators/profile'
import { focusFirstInvalidField } from '@/lib/focus'
import { applyFormApiError } from '@/lib/form-errors'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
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
import { Textarea } from '@/components/ui/textarea'
import { BasicPage } from '@/components/global-layout/basic-page'
import { Main } from '@/components/layout/main'
import { PasswordInput } from '@/components/password-input'

export function SettingsProfile() {
  const { t, i18n } = useTranslation('settings')
  const user = useAuthStore((state) => state.user)
  const refreshMe = useAuthStore((state) => state.refreshMe)

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(createProfileFormSchema()),
    defaultValues: toProfileFormValues(user),
  })

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(createPasswordSchema()),
    defaultValues: {
      current_password: '',
      password: '',
      password_confirmation: '',
    },
  })

  useEffect(() => {
    profileForm.reset(toProfileFormValues(user))
  }, [i18n.language, profileForm, user])

  useEffect(() => {
    passwordForm.clearErrors()
  }, [i18n.language, passwordForm])

  function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    const formElement = event.currentTarget
    profileForm.clearErrors('root')
    void profileForm.handleSubmit(
      async (values) => {
        try {
          await updateProfile(toProfilePayload(values))
          await refreshMe()
          toast.success(t('profile.updateSuccess'))
        } catch (err) {
          const mapped = applyFormApiError(err, profileForm.setError)
          if (mapped) {
            requestAnimationFrame(() => focusFirstInvalidField(formElement))
            return
          }
          profileForm.setError('root', {
            type: 'server',
            message: getErrorMessage(err, t('profile.errorUpdate')),
          })
        }
      },
      () => {
        requestAnimationFrame(() => focusFirstInvalidField(formElement))
      }
    )(event)
  }

  function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    const formElement = event.currentTarget
    passwordForm.clearErrors('root')
    void passwordForm.handleSubmit(
      async (values) => {
        try {
          await changePassword(values)
          passwordForm.reset({
            current_password: '',
            password: '',
            password_confirmation: '',
          })
          toast.success(t('profile.passwordSuccess'))
        } catch (err) {
          const mapped = applyFormApiError(err, passwordForm.setError)
          if (mapped) {
            requestAnimationFrame(() => focusFirstInvalidField(formElement))
            return
          }
          passwordForm.setError('root', {
            type: 'server',
            message: getErrorMessage(err, t('profile.errorPassword')),
          })
        }
      },
      () => {
        requestAnimationFrame(() => focusFirstInvalidField(formElement))
      }
    )(event)
  }

  const profileSubmitting = profileForm.formState.isSubmitting
  const passwordSubmitting = passwordForm.formState.isSubmitting
  const profileError = profileForm.formState.errors.root?.message ?? ''
  const passwordError = passwordForm.formState.errors.root?.message ?? ''

  return (
    <Main>
      <BasicPage
        title={t('profile.title')}
        description={t('profile.description')}
      >
        <div className='grid gap-6 lg:grid-cols-2'>
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2 text-base'>
                <UserCheck className='size-4 text-primary' />
                {t('profile.formTitle')}
              </CardTitle>
              <CardDescription>{t('profile.formDescription')}</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...profileForm}>
                <form
                  className='grid gap-4'
                  noValidate
                  onSubmit={handleProfileSubmit}
                >
                  {profileError && (
                    <div
                      role='alert'
                      className='rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive'
                    >
                      {profileError}
                    </div>
                  )}

                  <FormField
                    control={profileForm.control}
                    name='name'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {t('profile.nameLabel')}{' '}
                          <span className='text-destructive'>*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('profile.namePlaceholder')}
                            disabled={profileSubmitting}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={profileForm.control}
                    name='username'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {t('profile.usernameLabel')}{' '}
                          <span className='text-destructive'>*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('profile.usernamePlaceholder')}
                            disabled={profileSubmitting}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={profileForm.control}
                    name='email'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('profile.emailLabel')}</FormLabel>
                        <FormControl>
                          <Input
                            type='email'
                            placeholder={t('profile.emailPlaceholder')}
                            disabled={profileSubmitting}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={profileForm.control}
                    name='phone'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('profile.phoneLabel')}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('profile.phonePlaceholder')}
                            disabled={profileSubmitting}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={profileForm.control}
                    name='address'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('profile.addressLabel')}</FormLabel>
                        <FormControl>
                          <Textarea
                            rows={3}
                            placeholder={t('profile.addressPlaceholder')}
                            disabled={profileSubmitting}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button type='submit' disabled={profileSubmitting}>
                    {profileSubmitting && <Spinner className='mr-2' />}
                    {t('profile.saveProfile')}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2 text-base'>
                <KeyRound className='size-4 text-primary' />
                {t('profile.passwordTitle')}
              </CardTitle>
              <CardDescription>{t('profile.passwordDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...passwordForm}>
                <form
                  className='grid gap-4'
                  noValidate
                  onSubmit={handlePasswordSubmit}
                >
                  {passwordError && (
                    <div
                      role='alert'
                      className='rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive'
                    >
                      {passwordError}
                    </div>
                  )}

                  <FormField
                    control={passwordForm.control}
                    name='current_password'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {t('profile.currentPasswordLabel')}{' '}
                          <span className='text-destructive'>*</span>
                        </FormLabel>
                        <FormControl>
                          <PasswordInput
                            autoComplete='current-password'
                            disabled={passwordSubmitting}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={passwordForm.control}
                    name='password'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {t('profile.newPasswordLabel')}{' '}
                          <span className='text-destructive'>*</span>
                        </FormLabel>
                        <FormControl>
                          <PasswordInput
                            autoComplete='new-password'
                            disabled={passwordSubmitting}
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          {t('profile.passwordMinHint')}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={passwordForm.control}
                    name='password_confirmation'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {t('profile.confirmPasswordLabel')}{' '}
                          <span className='text-destructive'>*</span>
                        </FormLabel>
                        <FormControl>
                          <PasswordInput
                            autoComplete='new-password'
                            disabled={passwordSubmitting}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button type='submit' disabled={passwordSubmitting}>
                    {passwordSubmitting && <Spinner className='mr-2' />}
                    {t('profile.savePassword')}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </BasicPage>
    </Main>
  )
}

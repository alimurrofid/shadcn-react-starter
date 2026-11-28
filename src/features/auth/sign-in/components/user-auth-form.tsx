import { type FormEvent, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { type SignInFormValues, createSignInSchema } from '@/validators/auth'
import { focusFirstInvalidField } from '@/lib/focus'
import { applyFormApiError } from '@/lib/form-errors'
import { handleServerError } from '@/lib/handle-server-error'
import { cn } from '@/lib/utils'
import { USE_MOCK } from '@/constants/app-config'
import { useAuth } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/password-input'

interface UserAuthFormProps extends React.HTMLAttributes<HTMLFormElement> {
  redirectTo?: string
}

export function UserAuthForm({
  className,
  redirectTo,
  ...props
}: UserAuthFormProps) {
  const { t } = useTranslation('auth')
  const { login } = useAuth()

  const schema = useMemo(() => createSignInSchema(t), [t])

  const form = useForm<SignInFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      username: '',
      password: '',
      remember: false,
    },
  })

  const { isSubmitting } = form.formState

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    const formElement = event.currentTarget
    void form.handleSubmit(
      async (data) => {
        try {
          await login(data, redirectTo)
        } catch (error) {
          const mapped = applyFormApiError(error, form.setError)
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
    <Form {...form}>
      <form
        noValidate
        onSubmit={handleFormSubmit}
        className={cn('grid gap-5', className)}
        {...props}
      >
        <FormField
          control={form.control}
          name='username'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('signIn.usernameLabel')}</FormLabel>
              <FormControl>
                <Input
                  autoComplete='username'
                  placeholder={t('signIn.usernamePlaceholder')}
                  className='h-10 rounded-lg'
                  tabIndex={1}
                  disabled={isSubmitting}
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
            <FormItem>
              <FormLabel>{t('signIn.passwordLabel')}</FormLabel>
              <FormControl>
                <PasswordInput
                  autoComplete='current-password'
                  placeholder={t('signIn.passwordPlaceholder')}
                  className='h-10 rounded-lg'
                  tabIndex={2}
                  disabled={isSubmitting}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='remember'
          render={({ field }) => (
            <FormItem className='flex flex-row items-center gap-2 space-y-0 pt-1'>
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(checked) =>
                    field.onChange(Boolean(checked))
                  }
                  tabIndex={3}
                  disabled={isSubmitting}
                />
              </FormControl>
              <FormLabel className='cursor-pointer text-sm font-normal text-muted-foreground hover:text-foreground'>
                {t('signIn.rememberMe')}
              </FormLabel>
            </FormItem>
          )}
        />

        {USE_MOCK && (
          <div className='rounded-lg border border-border/80 bg-muted/50 px-3.5 py-2.5 text-xs text-muted-foreground'>
            <p className='font-medium text-foreground'>
              {t('signIn.demoTitle')}
            </p>
            <p>{t('signIn.demoHint')}</p>
          </div>
        )}

        <Button
          type='submit'
          className='mt-2 h-10 w-full rounded-lg font-medium shadow transition-all'
          tabIndex={4}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 className='mr-2 size-4 animate-spin' />
              {t('signIn.submitting')}
            </>
          ) : (
            t('signIn.submit')
          )}
        </Button>
      </form>
    </Form>
  )
}

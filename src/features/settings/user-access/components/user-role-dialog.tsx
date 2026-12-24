import { type FormEvent, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { Role, UserAccess } from '@/types/api'
import { useAuthStore } from '@/stores/auth-store'
import {
  type UserAccessFormValues,
  createUserAccessSchema,
} from '@/validators/access'
import { getErrorMessage } from '@/lib/error-message'
import { focusFirstInvalidField } from '@/lib/focus'
import { applyFormApiError } from '@/lib/form-errors'
import { Checkbox } from '@/components/ui/checkbox'
import { FormDialog } from '@/components/form-dialog'
import { useSetUserAccessMutation } from '../hooks/use-user-access-mutations'

interface UserRoleDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userAccess?: UserAccess | null
  roles: Role[]
}

export function UserRoleDialog({
  open,
  onOpenChange,
  userAccess,
  roles,
}: UserRoleDialogProps) {
  const { t } = useTranslation('settings')
  const setUserAccessMutation = useSetUserAccessMutation()
  const currentUserId = useAuthStore((state) => state.user?.m_users_id)

  const isSelf =
    currentUserId !== undefined && userAccess?.m_users_id === currentUserId

  const availableRoles = useMemo(() => {
    const assignedIds = new Set(
      (userAccess?.roles ?? []).map((role) => role.m_roles_id)
    )
    const fromOptions = roles
      .filter((role) => role.is_active || assignedIds.has(role.m_roles_id))
      .map((role) => ({
        m_roles_id: role.m_roles_id,
        code: role.code,
        name: role.name,
        is_active: role.is_active,
        is_super_admin: role.is_super_admin,
      }))
    const optionIds = new Set(fromOptions.map((role) => role.m_roles_id))
    const missingAssigned = (userAccess?.roles ?? [])
      .filter((role) => !optionIds.has(role.m_roles_id))
      .map((role) => ({
        m_roles_id: role.m_roles_id,
        code: role.code,
        name: role.name,
        is_active: true,
        is_super_admin: role.code === 'super-admin',
      }))
    return [...fromOptions, ...missingAssigned]
  }, [roles, userAccess?.roles])

  const showSelfSuperAdminNote = useMemo(() => {
    if (!isSelf) return false
    const roleMap = new Map(roles.map((role) => [role.m_roles_id, role]))
    return (userAccess?.roles ?? []).some((assigned) => {
      const fullRole = roleMap.get(assigned.m_roles_id)
      return (
        Boolean(fullRole?.is_super_admin) || assigned.code === 'super-admin'
      )
    })
  }, [isSelf, roles, userAccess?.roles])

  const form = useForm<UserAccessFormValues>({
    resolver: zodResolver(createUserAccessSchema(t)),
    defaultValues: {
      roles: [],
      direct_permissions: [],
    },
  })

  const { isSubmitting } = form.formState
  const generalError = form.formState.errors.root?.message ?? ''

  useEffect(() => {
    if (!open) return
    form.reset({
      roles: userAccess?.roles.map((role) => role.m_roles_id) ?? [],
      direct_permissions: [...(userAccess?.direct_permission_ids ?? [])],
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, open, userAccess?.m_users_id])

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    if (!userAccess) {
      event.preventDefault()
      return
    }

    const formElement = event.currentTarget
    form.clearErrors('root')
    void form.handleSubmit(
      async (values) => {
        try {
          await setUserAccessMutation.mutateAsync({
            userId: userAccess.m_users_id,
            payload: {
              roles: values.roles,
              direct_permissions: values.direct_permissions,
            },
            successMessage: t('userAccess.toast.rolesUpdated'),
          })
          onOpenChange(false)
        } catch (err) {
          const mapped = applyFormApiError(err, form)
          if (mapped) {
            requestAnimationFrame(() => focusFirstInvalidField(formElement))
            return
          }
          form.setError('root', {
            type: 'server',
            message: getErrorMessage(err, t('userAccess.toast.rolesError')),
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
      title={
        userAccess
          ? t('userAccess.rolesDialogTitle', {
              name: userAccess.name || userAccess.username,
            })
          : t('userAccess.rolesDialogTitleFallback')
      }
      description={t('userAccess.rolesDialogDesc')}
      formId='user-role-form'
      submitLabel={t('userAccess.saveRolesAction')}
      submitting={isSubmitting || setUserAccessMutation.isPending}
      size='lg'
      scrollBody={false}
    >
      <form
        id='user-role-form'
        className='flex min-h-0 flex-1 flex-col space-y-4 overflow-hidden'
        onSubmit={handleFormSubmit}
      >
        {generalError && (
          <div
            role='alert'
            className='shrink-0 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive'
          >
            {generalError}
          </div>
        )}

        {showSelfSuperAdminNote && (
          <p className='shrink-0 text-sm text-muted-foreground'>
            {t('userAccess.selfSuperAdminNote')}
          </p>
        )}

        <Controller
          control={form.control}
          name='roles'
          render={({ field, fieldState }) => (
            <div className='flex min-h-0 flex-1 flex-col space-y-2'>
              <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1'>
                <div className='grid gap-2 sm:grid-cols-2'>
                  {availableRoles.map((role) => {
                    const checked = field.value.includes(role.m_roles_id)
                    return (
                      <label
                        key={role.m_roles_id}
                        htmlFor={`role-option-${role.m_roles_id}`}
                        className='flex cursor-pointer items-center gap-2.5 rounded-lg border p-3 text-sm transition-colors hover:bg-muted/50'
                      >
                        <Checkbox
                          id={`role-option-${role.m_roles_id}`}
                          aria-label={role.name}
                          checked={checked}
                          disabled={isSubmitting}
                          onCheckedChange={(state) => {
                            const next = new Set(field.value)
                            if (state === true) next.add(role.m_roles_id)
                            else next.delete(role.m_roles_id)
                            field.onChange(Array.from(next))
                          }}
                        />
                        <div className='grid'>
                          <span className='font-medium text-foreground'>
                            {role.is_active
                              ? role.name
                              : `${role.name} (${t('userAccess.inactiveTag')})`}
                          </span>
                          <span className='font-mono text-xs text-muted-foreground'>
                            {role.code}
                          </span>
                        </div>
                      </label>
                    )
                  })}
                </div>
              </div>
              {fieldState.error?.message && (
                <p className='shrink-0 text-sm text-destructive'>
                  {fieldState.error.message}
                </p>
              )}
            </div>
          )}
        />
      </form>
    </FormDialog>
  )
}

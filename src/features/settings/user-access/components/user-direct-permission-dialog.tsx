import { type FormEvent, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { Permission, UserAccess } from '@/types/api'
import {
  type UserAccessFormValues,
  createUserAccessSchema,
} from '@/validators/access'
import { getErrorMessage } from '@/lib/error-message'
import { focusFirstInvalidField } from '@/lib/focus'
import { applyFormApiError } from '@/lib/form-errors'
import {
  EntityCheckboxList,
  type EntityCheckboxItem,
} from '@/components/entity-checkbox-list'
import { FormDialog } from '@/components/form-dialog'
import { useSetUserAccessMutation } from '../hooks/use-user-access-mutations'

interface UserDirectPermissionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userAccess?: UserAccess | null
  permissions: Permission[]
}

export function UserDirectPermissionDialog({
  open,
  onOpenChange,
  userAccess,
  permissions,
}: UserDirectPermissionDialogProps) {
  const { t } = useTranslation('settings')
  const setUserAccessMutation = useSetUserAccessMutation()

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

  const permissionItems = useMemo<EntityCheckboxItem[]>(() => {
    const assignedIds = new Set(userAccess?.direct_permission_ids ?? [])
    return permissions
      .filter(
        (permission) =>
          permission.is_active || assignedIds.has(permission.m_permissions_id)
      )
      .map((permission) => ({
        id: permission.m_permissions_id,
        label: permission.is_active
          ? permission.name
          : `${permission.name} (${t('userAccess.inactiveTag')})`,
        description: permission.code,
        group: permission.group_name,
      }))
  }, [permissions, t, userAccess?.direct_permission_ids])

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
              roles: userAccess.roles.map((role) => role.m_roles_id),
              direct_permissions: values.direct_permissions,
            },
            successMessage: t('userAccess.toast.permissionsUpdated'),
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
            message: getErrorMessage(
              err,
              t('userAccess.toast.permissionsError')
            ),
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
          ? t('userAccess.directPermsDialogTitle', {
              name: userAccess.name || userAccess.username,
            })
          : t('userAccess.directPermsDialogTitleFallback')
      }
      description={t('userAccess.directPermsDialogDesc')}
      formId='user-direct-permission-form'
      submitLabel={t('userAccess.savePermissionsAction')}
      submitting={isSubmitting || setUserAccessMutation.isPending}
      size='lg'
      scrollBody={false}
    >
      <form
        id='user-direct-permission-form'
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

        <Controller
          control={form.control}
          name='direct_permissions'
          render={({ field, fieldState }) => (
            <div className='flex min-h-0 flex-1 flex-col space-y-2'>
              <EntityCheckboxList
                fillHeight
                items={permissionItems}
                value={field.value}
                onChange={field.onChange}
                disabled={isSubmitting}
                searchPlaceholder={t('userAccess.searchPermissions')}
                emptyText={t('userAccess.emptyPermissions')}
              />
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

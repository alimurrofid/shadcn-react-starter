import { type FormEvent, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { Permission, RolePermissionSummary } from '@/types/api'
import {
  type RolePermissionsFormValues,
  createRolePermissionsSchema,
} from '@/validators/access'
import { getErrorMessage } from '@/lib/error-message'
import { focusFirstInvalidField } from '@/lib/focus'
import { applyFormApiError } from '@/lib/form-errors'
import {
  EntityCheckboxList,
  type EntityCheckboxItem,
} from '@/components/entity-checkbox-list'
import { FormDialog } from '@/components/form-dialog'
import { useSetRolePermissionsMutation } from '../hooks/use-role-permissions-mutations'

interface RolePermissionsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  role?: RolePermissionSummary | null
  permissions: Permission[]
}

export function RolePermissionsDialog({
  open,
  onOpenChange,
  role,
  permissions,
}: RolePermissionsDialogProps) {
  const { t } = useTranslation('settings')
  const setRolePermissionsMutation = useSetRolePermissionsMutation()
  const isSuperAdmin = Boolean(role?.is_super_admin)

  const form = useForm<RolePermissionsFormValues>({
    resolver: zodResolver(createRolePermissionsSchema(t)),
    defaultValues: {
      permissions: [],
    },
  })

  const { isSubmitting } = form.formState
  const generalError = form.formState.errors.root?.message ?? ''

  useEffect(() => {
    if (!open) return
    form.reset({
      permissions: [...(role?.permission_ids ?? [])],
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, open, role?.m_roles_id])

  const permissionItems = useMemo<EntityCheckboxItem[]>(() => {
    const assignedIds = new Set(role?.permission_ids ?? [])
    return permissions
      .filter(
        (permission) =>
          permission.is_active || assignedIds.has(permission.m_permissions_id)
      )
      .map((permission) => ({
        id: permission.m_permissions_id,
        label: permission.is_active
          ? permission.name
          : `${permission.name} (${t('rolePermissions.inactiveTag')})`,
        description: permission.code,
        group: permission.group_name,
      }))
  }, [permissions, role?.permission_ids, t])

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    if (!role || isSuperAdmin) {
      event.preventDefault()
      return
    }

    const formElement = event.currentTarget
    form.clearErrors('root')
    void form.handleSubmit(
      async (values) => {
        try {
          await setRolePermissionsMutation.mutateAsync({
            roleId: role.m_roles_id,
            permissions: values.permissions,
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
            message: getErrorMessage(err, t('rolePermissions.toast.saveError')),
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
        role
          ? t('rolePermissions.editTitle', { name: role.name })
          : t('rolePermissions.editTitleFallback')
      }
      description={t('rolePermissions.editDesc')}
      formId='role-permissions-form'
      submitLabel={t('rolePermissions.saveAction')}
      submitting={isSubmitting || setRolePermissionsMutation.isPending}
      readOnly={isSuperAdmin}
      size='lg'
      scrollBody={false}
    >
      <form
        id='role-permissions-form'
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

        {isSuperAdmin && (
          <p className='shrink-0 text-sm text-muted-foreground'>
            {t('rolePermissions.superAdminLocked')}
          </p>
        )}

        <Controller
          control={form.control}
          name='permissions'
          render={({ field, fieldState }) => (
            <div className='flex min-h-0 flex-1 flex-col space-y-2'>
              <EntityCheckboxList
                fillHeight
                items={permissionItems}
                value={field.value}
                onChange={field.onChange}
                disabled={
                  isSubmitting ||
                  setRolePermissionsMutation.isPending ||
                  isSuperAdmin
                }
                searchPlaceholder={t('rolePermissions.searchPermissions')}
                emptyText={t('rolePermissions.emptyPermissions')}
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

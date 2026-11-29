import { type FormEvent, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import type { Permission, RolePermissionSummary } from '@/types/api'
import { getErrorMessage } from '@/api/errors'
import { setRolePermissions } from '@/api/services/access'
import { useAuthStore } from '@/stores/auth-store'
import {
  type RolePermissionsFormValues,
  createRolePermissionsSchema,
} from '@/validators/access'
import { focusFirstInvalidField } from '@/lib/focus'
import { applyFormApiError } from '@/lib/form-errors'
import {
  EntityCheckboxList,
  type EntityCheckboxItem,
} from '@/components/entity-checkbox-list'
import { FormDialog } from '@/components/form-dialog'

interface RolePermissionsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  role?: RolePermissionSummary | null
  permissions: Permission[]
  onSaved: () => Promise<void> | void
}

export function RolePermissionsDialog({
  open,
  onOpenChange,
  role,
  permissions,
  onSaved,
}: RolePermissionsDialogProps) {
  const { t, i18n } = useTranslation('settings')
  const refreshMe = useAuthStore((state) => state.refreshMe)
  const isSuperAdmin = Boolean(role?.is_super_admin)

  const form = useForm<RolePermissionsFormValues>({
    resolver: zodResolver(createRolePermissionsSchema()),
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
  }, [form, i18n.language, open, role])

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
          await setRolePermissions(role.m_roles_id, values.permissions)
          toast.success(t('rolePermissions.toast.updated'))
          await onSaved()
          onOpenChange(false)
          await refreshMe().catch(() => {})
        } catch (err) {
          const mapped = applyFormApiError(err, form.setError)
          form.setError('root', {
            type: 'server',
            message: getErrorMessage(err, t('rolePermissions.toast.saveError')),
          })
          if (mapped) {
            requestAnimationFrame(() => focusFirstInvalidField(formElement))
          }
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
      submitting={isSubmitting}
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
                disabled={isSubmitting || isSuperAdmin}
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

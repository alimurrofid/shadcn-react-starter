import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { KeyRound } from 'lucide-react'
import type { Permission, RolePermissionSummary } from '@/types/api'
import { Input } from '@/components/ui/input'
import { FormDialog } from '@/components/form-dialog'

interface RolePermissionsViewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  role?: RolePermissionSummary | null
  permissions: Permission[]
}

export function RolePermissionsViewDialog({
  open,
  onOpenChange,
  role,
  permissions,
}: RolePermissionsViewDialogProps) {
  const { t } = useTranslation('settings')
  const [search, setSearch] = useState('')

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setSearch('')
    onOpenChange(nextOpen)
  }

  const filtered = useMemo(() => {
    if (!role) return []
    const ids = new Set(role.permission_ids ?? [])
    const assigned = permissions.filter((permission) =>
      ids.has(permission.m_permissions_id)
    )
    const query = search.trim().toLowerCase()
    if (!query) return assigned
    return assigned.filter(
      (permission) =>
        permission.name.toLowerCase().includes(query) ||
        permission.code.toLowerCase().includes(query)
    )
  }, [permissions, role, search])

  return (
    <FormDialog
      open={open}
      onOpenChange={handleOpenChange}
      readOnly
      title={
        role
          ? t('rolePermissions.viewTitle', { name: role.name })
          : t('rolePermissions.viewTitleFallback')
      }
      description={t('rolePermissions.viewDesc')}
      size='md'
      scrollBody={false}
    >
      <div className='flex min-h-0 flex-1 flex-col space-y-4 overflow-hidden'>
        <Input
          className='shrink-0'
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t('rolePermissions.searchPermissions')}
        />

        {filtered.length > 0 ? (
          <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1'>
            <div className='grid gap-2 sm:grid-cols-2'>
              {filtered.map((permission) => (
                <div
                  key={permission.m_permissions_id}
                  className='flex items-start gap-2 rounded-lg border bg-muted/20 p-2.5 text-sm'
                >
                  <KeyRound className='mt-0.5 size-4 shrink-0 text-muted-foreground' />
                  <div className='grid gap-0.5'>
                    <span className='text-xs leading-tight font-medium text-foreground'>
                      {permission.name}
                    </span>
                    <span className='font-mono text-[11px] text-muted-foreground'>
                      {permission.code}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className='py-8 text-center text-sm text-muted-foreground'>
            {t('rolePermissions.emptyPermissions')}
          </div>
        )}
      </div>
    </FormDialog>
  )
}

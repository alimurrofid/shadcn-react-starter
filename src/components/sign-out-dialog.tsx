import { useTranslation } from 'react-i18next'
import { useLocation } from '@tanstack/react-router'
import { useAuth } from '@/hooks/use-auth'
import { ConfirmDialog } from '@/components/confirm-dialog'

interface SignOutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SignOutDialog({ open, onOpenChange }: SignOutDialogProps) {
  const { t } = useTranslation('common')
  const location = useLocation()
  const { logout } = useAuth()

  const handleSignOut = async () => {
    await logout(location.href)
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('userMenu.confirmSignOutTitle')}
      desc={t('userMenu.confirmSignOutDesc')}
      confirmText={t('userMenu.confirmSignOutAction')}
      cancelBtnText={t('actions.cancel')}
      destructive
      handleConfirm={handleSignOut}
      className='sm:max-w-sm'
    />
  )
}

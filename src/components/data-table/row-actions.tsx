import { useTranslation } from 'react-i18next'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface DataTableRowActionsProps {
  canView?: boolean
  canUpdate?: boolean
  canDelete?: boolean
  onView?: () => void
  onEdit?: () => void
  onDelete?: () => void
}

export function DataTableRowActions({
  canView = true,
  canUpdate = true,
  canDelete = true,
  onView,
  onEdit,
  onDelete,
}: DataTableRowActionsProps) {
  const { t } = useTranslation(['common', 'errors'])

  return (
    <div className='flex items-center justify-end gap-1'>
      {onView && canView && (
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='size-8 text-blue-600 transition-colors hover:bg-blue-100 hover:text-blue-700 dark:text-blue-400 dark:hover:bg-blue-950 dark:hover:text-blue-300'
          title={t('common:actions.view')}
          aria-label={t('common:actions.view')}
          onClick={onView}
        >
          <Eye className='size-4' />
        </Button>
      )}
      {onEdit && (
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='size-8 text-amber-600 transition-colors hover:bg-amber-100 hover:text-amber-700 disabled:opacity-40 dark:text-amber-400 dark:hover:bg-amber-950 dark:hover:text-amber-300'
          disabled={!canUpdate}
          title={
            canUpdate ? t('common:actions.edit') : t('errors:api.forbidden')
          }
          aria-label={t('common:actions.edit')}
          onClick={onEdit}
        >
          <Pencil className='size-4' />
        </Button>
      )}
      {onDelete && (
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='size-8 text-rose-600 transition-colors hover:bg-rose-100 hover:text-rose-700 disabled:opacity-40 dark:text-rose-400 dark:hover:bg-rose-950 dark:hover:text-rose-300'
          disabled={!canDelete}
          title={
            canDelete ? t('common:actions.delete') : t('errors:api.forbidden')
          }
          aria-label={t('common:actions.delete')}
          onClick={onDelete}
        >
          <Trash2 className='size-4' />
        </Button>
      )}
    </div>
  )
}

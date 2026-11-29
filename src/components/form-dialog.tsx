import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface FormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  formId?: string
  onSubmit?: () => void
  submitLabel?: string
  cancelLabel?: string
  submitting?: boolean
  readOnly?: boolean
  size?: 'sm' | 'md' | 'lg' | 'xl'
  scrollBody?: boolean
  className?: string
  footer?: ReactNode
}

const SIZE_CLASSES: Record<NonNullable<FormDialogProps['size']>, string> = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
}

export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  formId,
  onSubmit,
  submitLabel,
  cancelLabel,
  submitting = false,
  readOnly = false,
  size = 'lg',
  scrollBody = true,
  className,
  footer,
}: FormDialogProps) {
  const { t } = useTranslation('common')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          'flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0',
          SIZE_CLASSES[size],
          className
        )}
      >
        <DialogHeader className='shrink-0 border-b px-6 py-4 text-left'>
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : (
            <DialogDescription className='sr-only'>{title}</DialogDescription>
          )}
        </DialogHeader>

        <div
          className={cn(
            scrollBody
              ? 'min-h-0 flex-1 overflow-y-auto px-6 py-4'
              : 'flex min-h-0 flex-1 flex-col overflow-hidden px-6 py-4'
          )}
        >
          {children}
        </div>

        <DialogFooter className='shrink-0 border-t px-6 py-3'>
          {footer ?? (
            <>
              <Button
                type='button'
                variant='outline'
                disabled={submitting}
                onClick={() => onOpenChange(false)}
              >
                {cancelLabel ??
                  (readOnly ? t('actions.close') : t('actions.cancel'))}
              </Button>
              {!readOnly && (
                <Button
                  type={formId ? 'submit' : 'button'}
                  form={formId}
                  onClick={formId ? undefined : onSubmit}
                  disabled={submitting}
                >
                  {submitting && (
                    <Loader2 className='mr-2 size-4 animate-spin' />
                  )}
                  {submitting
                    ? t('actions.saving')
                    : (submitLabel ?? t('actions.save'))}
                </Button>
              )}
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

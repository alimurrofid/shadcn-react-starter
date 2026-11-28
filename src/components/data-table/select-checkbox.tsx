import { useTranslation } from 'react-i18next'
import { Checkbox } from '@/components/ui/checkbox'

export function SelectAllHeader({
  checked,
  onToggle,
}: {
  checked: boolean | 'indeterminate'
  onToggle: (value: boolean) => void
}) {
  const { t } = useTranslation('table')
  return (
    <Checkbox
      checked={checked}
      onCheckedChange={(value) => onToggle(Boolean(value))}
      aria-label={t('selection.selectAll')}
      className='translate-y-[2px]'
    />
  )
}

export function SelectRowCell({
  checked,
  onToggle,
}: {
  checked: boolean
  onToggle: (value: boolean) => void
}) {
  const { t } = useTranslation('table')
  return (
    <Checkbox
      checked={checked}
      onCheckedChange={(value) => onToggle(Boolean(value))}
      aria-label={t('selection.selectRow')}
      className='translate-y-[2px]'
    />
  )
}

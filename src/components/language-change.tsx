import { useTranslation } from 'react-i18next'
import { Check, Languages } from 'lucide-react'
import { type AppLocale, SUPPORTED_LOCALES } from '@/plugins/i18n'
import { setAppLocale } from '@/plugins/i18n/setup'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const LOCALE_LABELS: Record<AppLocale, string> = {
  id: 'Indonesia',
  en: 'English',
}

export function LanguageChange() {
  const { i18n, t } = useTranslation('common')
  const currentLocale = (i18n.resolvedLanguage ?? i18n.language) as AppLocale

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant='ghost'
          size='icon'
          className='scale-95 rounded-full'
          aria-label={t('language.switchAriaLabel')}
          title={t('language.label')}
        >
          <Languages className='size-[1.2rem]' />
          <span className='sr-only'>{t('language.switchAriaLabel')}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        {SUPPORTED_LOCALES.map((locale) => (
          <DropdownMenuItem key={locale} onClick={() => setAppLocale(locale)}>
            <span>{LOCALE_LABELS[locale]}</span>
            <Check
              size={14}
              className={cn('ml-auto', currentLocale !== locale && 'hidden')}
            />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

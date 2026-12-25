import { resolveFormatLocale } from './locale'

export { DEFAULT_FORMAT_LOCALE } from './locale'
export const DEFAULT_TIMEZONE = 'Asia/Jakarta' as const

interface DateFormatOptions {
  locale?: string
  timeZone?: string
  fallback?: string
  dateStyle?: Intl.DateTimeFormatOptions['dateStyle']
  timeStyle?: Intl.DateTimeFormatOptions['timeStyle']
}

function toValidDate(
  value: Date | string | number | null | undefined
): Date | null {
  if (value === null || value === undefined || value === '') return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(
  value: Date | string | number | null | undefined,
  options: DateFormatOptions = {}
): string {
  const {
    locale = resolveFormatLocale(),
    timeZone = DEFAULT_TIMEZONE,
    fallback = '-',
    dateStyle = 'medium',
  } = options

  const date = toValidDate(value)
  if (!date) return fallback

  return new Intl.DateTimeFormat(locale, {
    dateStyle,
    timeZone,
  }).format(date)
}

export function formatDateTime(
  value: Date | string | number | null | undefined,
  options: DateFormatOptions = {}
): string {
  const {
    locale = resolveFormatLocale(),
    timeZone = DEFAULT_TIMEZONE,
    fallback = '-',
    dateStyle = 'medium',
    timeStyle = 'short',
  } = options

  const date = toValidDate(value)
  if (!date) return fallback

  return new Intl.DateTimeFormat(locale, {
    dateStyle,
    timeStyle,
    timeZone,
  }).format(date)
}

export function formatRelativeTime(
  value: Date | string | number | null | undefined,
  options: { locale?: string; fallback?: string; now?: Date } = {}
): string {
  const {
    locale = resolveFormatLocale(),
    fallback = '-',
    now = new Date(),
  } = options

  const date = toValidDate(value)
  if (!date) return fallback

  const diffSeconds = Math.round((date.getTime() - now.getTime()) / 1000)
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })

  const abs = Math.abs(diffSeconds)
  if (abs < 60) return rtf.format(diffSeconds, 'second')
  const diffMinutes = Math.round(diffSeconds / 60)
  if (Math.abs(diffMinutes) < 60) return rtf.format(diffMinutes, 'minute')
  const diffHours = Math.round(diffMinutes / 60)
  if (Math.abs(diffHours) < 24) return rtf.format(diffHours, 'hour')
  const diffDays = Math.round(diffHours / 24)
  if (Math.abs(diffDays) < 30) return rtf.format(diffDays, 'day')
  const diffMonths = Math.round(diffDays / 30)
  if (Math.abs(diffMonths) < 12) return rtf.format(diffMonths, 'month')
  return rtf.format(Math.round(diffMonths / 12), 'year')
}

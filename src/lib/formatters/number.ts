import { resolveFormatLocale } from './locale'

export const DEFAULT_CURRENCY = 'IDR' as const

interface NumberFormatOptions {
  locale?: string
  fallback?: string
  minimumFractionDigits?: number
  maximumFractionDigits?: number
}

interface CurrencyFormatOptions extends NumberFormatOptions {
  currency?: string
}

function toFiniteNumber(
  value: number | string | null | undefined
): number | null {
  if (value === null || value === undefined || value === '') return null
  const num = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(num) ? num : null
}

export function formatNumber(
  value: number | string | null | undefined,
  options: NumberFormatOptions = {}
): string {
  const {
    locale = resolveFormatLocale(),
    fallback = '-',
    minimumFractionDigits,
    maximumFractionDigits,
  } = options

  const num = toFiniteNumber(value)
  if (num === null) return fallback

  return new Intl.NumberFormat(locale, {
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(num)
}

export function formatCurrency(
  value: number | string | null | undefined,
  options: CurrencyFormatOptions = {}
): string {
  const {
    locale = resolveFormatLocale(),
    currency = DEFAULT_CURRENCY,
    fallback = '-',
    minimumFractionDigits = 0,
    maximumFractionDigits = 0,
  } = options

  const num = toFiniteNumber(value)
  if (num === null) return fallback

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(num)
}

export function formatPercent(
  value: number | string | null | undefined,
  options: NumberFormatOptions = {}
): string {
  const {
    locale = resolveFormatLocale(),
    fallback = '-',
    minimumFractionDigits = 0,
    maximumFractionDigits = 1,
  } = options

  const num = toFiniteNumber(value)
  if (num === null) return fallback

  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(num)
}

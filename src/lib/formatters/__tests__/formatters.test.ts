import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { setAppLocale } from '@/plugins/i18n/setup'
import {
  DEFAULT_CURRENCY,
  DEFAULT_FORMAT_LOCALE,
  DEFAULT_TIMEZONE,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  formatRelativeTime,
} from '../index'

describe('formatters', () => {
  beforeEach(() => {
    setAppLocale(DEFAULT_LOCALE)
  })

  afterEach(() => {
    setAppLocale(DEFAULT_LOCALE)
  })

  it('exposes Indonesian fallback locale, Jakarta timezone, and IDR currency', () => {
    expect(DEFAULT_FORMAT_LOCALE).toBe('id-ID')
    expect(DEFAULT_TIMEZONE).toBe('Asia/Jakarta')
    expect(DEFAULT_CURRENCY).toBe('IDR')
  })

  it('follows the active English locale by default', () => {
    setAppLocale('en')

    expect(formatNumber(12500)).toBe('12,500')
    expect(formatNumber(null)).toBe('-')
    expect(formatCurrency(35000).replace(/\u00a0/g, ' ')).toMatch(
      /IDR\s?35,000/
    )
    expect(formatCurrency(undefined)).toBe('-')
    expect(formatPercent(0.85)).toBe('85%')
  })

  it('switches defaults to Indonesian when the active locale is id', () => {
    setAppLocale('id')

    expect(formatNumber(12500)).toBe('12.500')
    expect(formatCurrency(35000).replace(/\u00a0/g, ' ')).toMatch(
      /Rp\s?35\.000/
    )
  })

  it('formats dates and date-times in Asia/Jakarta timezone for the active locale', () => {
    const iso = '2026-01-15T10:30:00.000Z'
    setAppLocale('en')
    expect(formatDate(iso)).toContain('2026')
    expect(formatDateTime(iso)).toContain('5:30')
    expect(formatDate('invalid-date')).toBe('-')

    setAppLocale('id')
    expect(formatDate(iso)).toContain('2026')
    expect(formatDateTime(iso)).toContain('17.30')
  })

  it('honors explicit locale and timezone options over active locale defaults', () => {
    setAppLocale('en')

    expect(formatNumber(12500, { locale: 'id-ID' })).toBe('12.500')
    expect(
      formatDate('2026-01-15T10:30:00.000Z', { locale: 'id-ID' })
    ).toContain('15 Jan')
    expect(
      formatDateTime('2026-01-15T10:30:00.000Z', {
        locale: 'en-US',
        timeZone: 'UTC',
      })
    ).toContain('10:30')
  })

  it('formats relative time consistently', () => {
    const now = new Date('2026-01-15T12:00:00.000Z')
    const twoHoursAgo = new Date('2026-01-15T10:00:00.000Z')
    expect(formatRelativeTime(twoHoursAgo, { now })).toContain('2')
    expect(formatRelativeTime(null, { now })).toBe('-')
  })
})

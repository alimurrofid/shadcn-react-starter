import { describe, expect, it } from 'vitest'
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
  it('exposes Indonesian default locale, Jakarta timezone, and IDR currency', () => {
    expect(DEFAULT_FORMAT_LOCALE).toBe('id-ID')
    expect(DEFAULT_TIMEZONE).toBe('Asia/Jakarta')
    expect(DEFAULT_CURRENCY).toBe('IDR')
  })

  it('formats numbers, IDR currency, and percentages cleanly', () => {
    expect(formatNumber(12500)).toBe('12.500')
    expect(formatNumber(null)).toBe('-')
    expect(formatCurrency(35000).replace(/\u00a0/g, ' ')).toMatch(
      /Rp\s?35\.000/
    )
    expect(formatCurrency(undefined)).toBe('-')
    expect(formatPercent(0.85)).toBe('85%')
  })

  it('formats dates and date-times in Asia/Jakarta timezone', () => {
    const iso = '2026-01-15T10:30:00.000Z'
    expect(formatDate(iso)).toContain('2026')
    expect(formatDateTime(iso)).toContain('17.30')
    expect(formatDate('invalid-date')).toBe('-')
  })

  it('formats relative time consistently', () => {
    const now = new Date('2026-01-15T12:00:00.000Z')
    const twoHoursAgo = new Date('2026-01-15T10:00:00.000Z')
    expect(formatRelativeTime(twoHoursAgo, { now })).toContain('2')
    expect(formatRelativeTime(null, { now })).toBe('-')
  })
})

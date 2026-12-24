import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_LOCALE } from '@/plugins/i18n'
import { i18n, setAppLocale } from '@/plugins/i18n/setup'
import {
  createProductSchema,
  toProductFormValues,
  toProductPayload,
} from '../product'

describe('product validator', () => {
  beforeEach(() => {
    setAppLocale(DEFAULT_LOCALE)
  })

  it('normalizes optional description blank string to null and parses numeric price/stock', () => {
    const payload = toProductPayload(
      {
        code: ' SKU-999 ',
        name: ' Kopi Kapal Api 200g ',
        brand: ' Mayora ',
        category: ' Beverages ',
        unit: 'pack',
        description: '',
        price: '25000',
        stock: '15',
        is_active: true,
      },
      i18n.t
    )

    expect(payload).toEqual({
      code: 'SKU-999',
      name: 'Kopi Kapal Api 200g',
      brand: 'Mayora',
      category: 'Beverages',
      unit: 'pack',
      description: null,
      price: 25000,
      stock: 15,
      is_active: true,
    })
  })

  it('rejects negative price, decimal stock, and missing required fields', () => {
    const result = createProductSchema(i18n.t).safeParse({
      code: '',
      name: '',
      brand: '',
      category: '',
      unit: '',
      description: '',
      price: '-50',
      stock: '2.5',
      is_active: true,
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      const fields = result.error.issues.map((issue) => issue.path[0])
      expect(fields).toContain('code')
      expect(fields).toContain('name')
      expect(fields).toContain('brand')
      expect(fields).toContain('category')
      expect(fields).toContain('unit')
      expect(fields).toContain('price')
      expect(fields).toContain('stock')
    }
  })

  it('maps product entity or null to form defaults cleanly', () => {
    expect(toProductFormValues(null)).toEqual({
      code: '',
      name: '',
      brand: '',
      category: '',
      unit: '',
      description: '',
      price: '0',
      stock: '0',
      is_active: true,
    })
  })

  it('rejects stock values exceeding int32 max', () => {
    const result = createProductSchema(i18n.t).safeParse({
      code: 'SKU-1',
      name: 'Item',
      brand: 'Brand',
      category: 'Cat',
      unit: 'pcs',
      description: '',
      price: '100',
      stock: '2147483648',
      is_active: true,
    })
    expect(result.success).toBe(false)
  })
})

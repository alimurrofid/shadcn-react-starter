import { z } from 'zod'
import type { CreateProductRequest, Product } from '@/types/api'
import {
  type Translate,
  optionalInputText,
  optionalText,
  requiredText,
} from './common'

export interface ProductFormValues {
  code: string
  name: string
  brand: string
  category: string
  unit: string
  description: string
  price: string
  stock: string
  is_active: boolean
}

function priceLabel(t: Translate) {
  return t('products:columns.price')
}

function stockLabel(t: Translate) {
  return t('products:columns.stock')
}

export function createProductFormSchema(t: Translate) {
  const price = priceLabel(t)
  const stock = stockLabel(t)

  return z.object({
    code: requiredText(t, t('products:columns.code'), 50),
    name: requiredText(t, t('products:columns.name'), 150),
    brand: requiredText(t, t('products:columns.brand'), 100),
    category: requiredText(t, t('products:columns.category'), 100),
    unit: requiredText(t, t('products:columns.unit'), 30),
    description: optionalInputText(
      t,
      t('products:form.descriptionLabel'),
      5000
    ),
    price: z
      .string()
      .trim()
      .min(1, t('common:validation.required', { field: price }))
      .refine(
        (value) => Number.isFinite(Number(value)),
        t('common:validation.numberInvalid', { field: price })
      )
      .refine(
        (value) => Number(value) >= 0,
        t('common:validation.minZero', { field: price })
      )
      .refine(
        (value) => Number(value) <= 9999999999999.99,
        t('common:validation.maxNumber', { field: price })
      ),
    stock: z
      .string()
      .trim()
      .min(1, t('common:validation.required', { field: stock }))
      .refine(
        (value) => Number.isFinite(Number(value)),
        t('common:validation.numberInvalid', { field: stock })
      )
      .refine(
        (value) => Number.isInteger(Number(value)),
        t('common:validation.integerInvalid', { field: stock })
      )
      .refine(
        (value) => Number(value) >= 0,
        t('common:validation.minZero', { field: stock })
      )
      .refine(
        (value) => Number(value) <= 2147483647,
        t('common:validation.maxNumber', { field: stock })
      ),
    is_active: z.boolean(),
  })
}

export function createProductSchema(t: Translate) {
  const price = priceLabel(t)
  const stock = stockLabel(t)

  return z.object({
    code: requiredText(t, t('products:columns.code'), 50),
    name: requiredText(t, t('products:columns.name'), 150),
    brand: requiredText(t, t('products:columns.brand'), 100),
    category: requiredText(t, t('products:columns.category'), 100),
    unit: requiredText(t, t('products:columns.unit'), 30),
    description: optionalText(t, t('products:form.descriptionLabel'), 5000),
    price: z
      .string()
      .trim()
      .min(1, t('common:validation.required', { field: price }))
      .refine(
        (value) => Number.isFinite(Number(value)),
        t('common:validation.numberInvalid', { field: price })
      )
      .transform((value) => Number(value))
      .pipe(
        z
          .number()
          .min(0, t('common:validation.minZero', { field: price }))
          .max(
            9999999999999.99,
            t('common:validation.maxNumber', { field: price })
          )
      ),
    stock: z
      .string()
      .trim()
      .min(1, t('common:validation.required', { field: stock }))
      .refine(
        (value) => Number.isFinite(Number(value)),
        t('common:validation.numberInvalid', { field: stock })
      )
      .transform((value) => Number(value))
      .pipe(
        z
          .number()
          .int(t('common:validation.integerInvalid', { field: stock }))
          .min(0, t('common:validation.minZero', { field: stock }))
          .max(2147483647, t('common:validation.maxNumber', { field: stock }))
      ),
    is_active: z.boolean(),
  })
}

export function toProductFormValues(
  product?: Product | null
): ProductFormValues {
  return {
    code: product?.code ?? '',
    name: product?.name ?? '',
    brand: product?.brand ?? '',
    category: product?.category ?? '',
    unit: product?.unit ?? '',
    description: product?.description ?? '',
    price: product ? String(product.price) : '0',
    stock: product ? String(product.stock) : '0',
    is_active: product?.is_active ?? true,
  }
}

export function toProductPayload(
  values: ProductFormValues,
  t: Translate
): CreateProductRequest {
  const payload = createProductSchema(t).parse(values)
  return payload satisfies CreateProductRequest
}

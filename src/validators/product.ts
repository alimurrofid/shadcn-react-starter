import { z } from 'zod'
import type { CreateProductRequest, Product } from '@/types/api'
import { i18n } from '@/plugins/i18n/setup'
import { optionalInputText, optionalText, requiredText } from './common'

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

export function createProductFormSchema() {
  const priceLabel = i18n.t('products:columns.price')
  const stockLabel = i18n.t('products:columns.stock')

  return z.object({
    code: requiredText(i18n.t('products:columns.code'), 50),
    name: requiredText(i18n.t('products:columns.name'), 150),
    brand: optionalInputText(i18n.t('products:columns.brand'), 100),
    category: optionalInputText(i18n.t('products:columns.category'), 100),
    unit: optionalInputText(i18n.t('products:columns.unit'), 30),
    description: optionalInputText(
      i18n.t('products:form.descriptionLabel'),
      5000
    ),
    price: z
      .string()
      .trim()
      .min(1, i18n.t('common:validation.required', { field: priceLabel }))
      .refine(
        (value) => Number.isFinite(Number(value)),
        i18n.t('common:validation.numberInvalid', { field: priceLabel })
      )
      .refine(
        (value) => Number(value) >= 0,
        i18n.t('common:validation.minZero', { field: priceLabel })
      )
      .refine(
        (value) => Number(value) <= 9999999999999.99,
        i18n.t('common:validation.maxNumber', { field: priceLabel })
      ),
    stock: z
      .string()
      .trim()
      .min(1, i18n.t('common:validation.required', { field: stockLabel }))
      .refine(
        (value) => Number.isFinite(Number(value)),
        i18n.t('common:validation.numberInvalid', { field: stockLabel })
      )
      .refine(
        (value) => Number.isInteger(Number(value)),
        i18n.t('common:validation.integerInvalid', { field: stockLabel })
      )
      .refine(
        (value) => Number(value) >= 0,
        i18n.t('common:validation.minZero', { field: stockLabel })
      ),
    is_active: z.boolean(),
  })
}

export function createProductSchema() {
  const priceLabel = i18n.t('products:columns.price')
  const stockLabel = i18n.t('products:columns.stock')

  return z.object({
    code: requiredText(i18n.t('products:columns.code'), 50),
    name: requiredText(i18n.t('products:columns.name'), 150),
    brand: optionalText(i18n.t('products:columns.brand'), 100),
    category: optionalText(i18n.t('products:columns.category'), 100),
    unit: optionalText(i18n.t('products:columns.unit'), 30),
    description: optionalText(i18n.t('products:form.descriptionLabel'), 5000),
    price: z
      .string()
      .trim()
      .min(1, i18n.t('common:validation.required', { field: priceLabel }))
      .refine(
        (value) => Number.isFinite(Number(value)),
        i18n.t('common:validation.numberInvalid', { field: priceLabel })
      )
      .transform((value) => Number(value))
      .pipe(
        z
          .number()
          .min(0, i18n.t('common:validation.minZero', { field: priceLabel }))
          .max(
            9999999999999.99,
            i18n.t('common:validation.maxNumber', { field: priceLabel })
          )
      ),
    stock: z
      .string()
      .trim()
      .min(1, i18n.t('common:validation.required', { field: stockLabel }))
      .refine(
        (value) => Number.isFinite(Number(value)),
        i18n.t('common:validation.numberInvalid', { field: stockLabel })
      )
      .transform((value) => Number(value))
      .pipe(
        z
          .number()
          .int(
            i18n.t('common:validation.integerInvalid', { field: stockLabel })
          )
          .min(0, i18n.t('common:validation.minZero', { field: stockLabel }))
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
  values: ProductFormValues
): CreateProductRequest {
  return createProductSchema().parse(values)
}

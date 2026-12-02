import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { isApiError } from '@/api/errors'

interface ApplyFormApiErrorOptions<TFieldValues extends FieldValues> {
  fieldMap?: Record<string, Path<TFieldValues>>
}

function hasValuePath(values: unknown, path: string): boolean {
  let current: unknown = values

  for (const segment of path.split('.')) {
    if (Array.isArray(current)) {
      const index = Number(segment)
      if (!Number.isInteger(index) || index < 0 || index >= current.length) {
        return false
      }
      current = current[index]
      continue
    }

    if (
      typeof current !== 'object' ||
      current === null ||
      !(segment in current)
    ) {
      return false
    }

    current = (current as Record<string, unknown>)[segment]
  }

  return true
}

/**
 * Maps backend `VALIDATION_ERROR` field errors from `ApiError` onto React Hook Form fields.
 *
 * Returns `true` only when every backend error was attached to a known form
 * field. Unmapped fields return `false` so callers can also show a generic
 * toast instead of failing silently.
 */
export function applyFormApiError<TFieldValues extends FieldValues>(
  error: unknown,
  form: UseFormReturn<TFieldValues>,
  options: ApplyFormApiErrorOptions<TFieldValues> = {}
): boolean {
  if (!isApiError(error)) return false

  const entries = Object.entries(error.errors)
  if (entries.length === 0) return false

  const values = form.getValues()
  let applied = false
  let hasUnmappedError = false

  for (const [field, messages] of entries) {
    const message = messages?.[0]
    if (!message) continue

    const mappedField = options.fieldMap?.[field]
    if (!mappedField && !hasValuePath(values, field)) {
      hasUnmappedError = true
      continue
    }

    form.setError((mappedField ?? field) as Path<TFieldValues>, {
      type: 'server',
      message,
    })
    applied = true
  }

  return applied && !hasUnmappedError
}

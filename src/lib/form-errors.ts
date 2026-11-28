import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { isApiError } from '@/api/errors'

interface ApplyFormApiErrorOptions<TFieldValues extends FieldValues> {
  fieldMap?: Record<string, Path<TFieldValues>>
}

/**
 * Maps backend `VALIDATION_ERROR` field errors from `ApiError` onto React Hook Form fields.
 * Returns `true` when at least one field error was applied so callers can skip generic error toasts.
 */
export function applyFormApiError<TFieldValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TFieldValues>,
  options: ApplyFormApiErrorOptions<TFieldValues> = {}
): boolean {
  if (!isApiError(error)) return false

  const entries = Object.entries(error.errors)
  if (entries.length === 0) return false

  let applied = false
  for (const [field, messages] of entries) {
    const message = messages?.[0]
    if (!message) continue
    const targetField =
      options.fieldMap?.[field] ?? (field as Path<TFieldValues>)
    setError(targetField, { type: 'server', message })
    applied = true
  }

  return applied
}

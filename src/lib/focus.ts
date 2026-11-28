/**
 * Moves focus to the first invalid form control inside the given root element.
 */
export function focusFirstInvalidField(root?: ParentNode | null): boolean {
  const container = root ?? (typeof document !== 'undefined' ? document : null)
  if (!container) return false

  const target = container.querySelector<HTMLElement>(
    '[aria-invalid="true"], [data-invalid="true"] input, [data-invalid="true"] textarea, [data-invalid="true"] select'
  )

  if (!target) return false

  target.focus()
  if (typeof target.scrollIntoView === 'function') {
    target.scrollIntoView({ block: 'nearest' })
  }
  return true
}

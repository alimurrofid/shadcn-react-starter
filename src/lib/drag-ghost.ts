/**
 * Builds an offscreen styled badge used as the native HTML5 drag image when reordering columns or rows.
 */
export function createDragGhost(
  label: string,
  kind: 'column' | 'row' = 'column'
): HTMLDivElement {
  const ghost = document.createElement('div')
  ghost.textContent = label
  ghost.dataset.dragKind = kind
  ghost.style.position = 'fixed'
  ghost.style.top = '-9999px'
  ghost.style.left = '-9999px'
  ghost.style.padding = '6px 12px'
  ghost.style.borderRadius = '6px'
  ghost.style.fontSize = '12px'
  ghost.style.fontWeight = '600'
  ghost.style.background = 'var(--popover, #18181b)'
  ghost.style.color = 'var(--popover-foreground, #fafafa)'
  ghost.style.border = '1px solid var(--border, #27272a)'
  ghost.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.2)'
  ghost.style.pointerEvents = 'none'
  ghost.style.zIndex = '9999'
  return ghost
}

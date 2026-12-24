import type { useNavigate } from '@tanstack/react-router'
import { isSafeInternalPath } from './redirect'

type NavigateFn = ReturnType<typeof useNavigate>

interface NavigateToInternalUrlOptions {
  replace?: boolean
}

/**
 * Single adapter for imperative navigation to runtime URLs (for example the
 * redirect target after login). Static routes should keep using typed `to`
 * literals directly.
 */
export function navigateToInternalUrl(
  navigate: NavigateFn,
  url: string,
  options: NavigateToInternalUrlOptions = {}
): Promise<void> {
  if (!isSafeInternalPath(url)) {
    return Promise.resolve()
  }

  if (url.includes('?') || url.includes('#')) {
    return navigate({ href: url, ...options }) as Promise<void>
  }

  return navigate({ to: url as never, ...options }) as Promise<void>
}

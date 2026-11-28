import { useEffect } from 'react'
import {
  type ColorMode,
  type ResolvedColorMode,
  THEME_PRESETS,
  type ThemePreset,
  type ThemeRadius,
} from '@/constants/themes'

const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)'

function getSystemPrefersDark(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false
  }
  return window.matchMedia(DARK_MEDIA_QUERY).matches
}

function resolveColorMode(
  colorMode: ColorMode,
  isSystemDark = getSystemPrefersDark()
): ResolvedColorMode {
  if (colorMode === 'system') {
    return isSystemDark ? 'dark' : 'light'
  }
  return colorMode
}

export function applyThemeToDocument({
  theme,
  colorMode,
  radius,
}: {
  theme: ThemePreset
  colorMode: ColorMode
  radius: ThemeRadius
}): ResolvedColorMode {
  const resolved = resolveColorMode(colorMode)
  if (typeof document === 'undefined') return resolved

  const root = document.documentElement
  root.classList.remove('light', 'dark')
  root.classList.add(resolved)

  for (const preset of THEME_PRESETS) {
    if (preset.name !== 'default') {
      root.classList.remove(`theme-${preset.name}`)
    }
  }
  if (theme !== 'default') {
    root.classList.add(`theme-${theme}`)
  }

  root.style.setProperty('--radius', `${radius}rem`)

  const metaThemeColor = document.querySelector("meta[name='theme-color']")
  if (metaThemeColor) {
    metaThemeColor.setAttribute(
      'content',
      resolved === 'dark' ? '#020817' : '#ffffff'
    )
  }

  return resolved
}

function subscribeSystemColorScheme(
  onChange: (isDark: boolean) => void
): () => void {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return () => {}
  }
  const media = window.matchMedia(DARK_MEDIA_QUERY)
  const listener = (event: MediaQueryListEvent) => {
    onChange(event.matches)
  }
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}

export function useSystemThemeObserver(
  colorMode: ColorMode,
  onSystemChange: () => void
) {
  useEffect(() => {
    if (colorMode !== 'system') return
    return subscribeSystemColorScheme(onSystemChange)
  }, [colorMode, onSystemChange])
}

import { useEffect } from 'react'
import { subscribeSystemColorScheme } from '@/lib/theme'
import type { ColorMode } from '@/constants/themes'

export function useSystemThemeObserver(
  colorMode: ColorMode,
  onSystemChange: () => void
) {
  useEffect(() => {
    if (colorMode !== 'system') return
    return subscribeSystemColorScheme(onSystemChange)
  }, [colorMode, onSystemChange])
}

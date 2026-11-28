import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_COLOR_MODE } from '@/constants/app'
import {
  type ColorMode,
  type ResolvedColorMode,
  THEME_STORAGE_KEY,
  type ThemePreset,
  type ThemeRadius,
} from '@/constants/themes'
import { applyThemeToDocument } from '@/hooks/use-system-theme'

export const DEFAULT_THEME_PRESET: ThemePreset = 'default'
export const DEFAULT_THEME_RADIUS: ThemeRadius = 0.625

interface ThemeStoreState {
  theme: ThemePreset
  colorMode: ColorMode
  radius: ThemeRadius
  resolvedColorMode: ResolvedColorMode
  setTheme: (theme: ThemePreset) => void
  setColorMode: (colorMode: ColorMode) => void
  setRadius: (radius: ThemeRadius) => void
  syncDocumentTheme: () => void
  resetTheme: () => void
}

function applyAndResolve(
  theme: ThemePreset,
  colorMode: ColorMode,
  radius: ThemeRadius
): ResolvedColorMode {
  return applyThemeToDocument({ theme, colorMode, radius })
}

export const useThemeStore = create<ThemeStoreState>()(
  persist(
    (set, get) => ({
      theme: DEFAULT_THEME_PRESET,
      colorMode: DEFAULT_COLOR_MODE,
      radius: DEFAULT_THEME_RADIUS,
      resolvedColorMode: applyAndResolve(
        DEFAULT_THEME_PRESET,
        DEFAULT_COLOR_MODE,
        DEFAULT_THEME_RADIUS
      ),

      setTheme: (theme) => {
        const { colorMode, radius } = get()
        const resolvedColorMode = applyAndResolve(theme, colorMode, radius)
        set({ theme, resolvedColorMode })
      },

      setColorMode: (colorMode) => {
        const { theme, radius } = get()
        const resolvedColorMode = applyAndResolve(theme, colorMode, radius)
        set({ colorMode, resolvedColorMode })
      },

      setRadius: (radius) => {
        const { theme, colorMode } = get()
        const resolvedColorMode = applyAndResolve(theme, colorMode, radius)
        set({ radius, resolvedColorMode })
      },

      syncDocumentTheme: () => {
        const { theme, colorMode, radius } = get()
        const resolvedColorMode = applyAndResolve(theme, colorMode, radius)
        set({ resolvedColorMode })
      },

      resetTheme: () => {
        const resolvedColorMode = applyAndResolve(
          DEFAULT_THEME_PRESET,
          DEFAULT_COLOR_MODE,
          DEFAULT_THEME_RADIUS
        )
        set({
          theme: DEFAULT_THEME_PRESET,
          colorMode: DEFAULT_COLOR_MODE,
          radius: DEFAULT_THEME_RADIUS,
          resolvedColorMode,
        })
      },
    }),
    {
      name: THEME_STORAGE_KEY,
      partialize: (state) => ({
        theme: state.theme,
        colorMode: state.colorMode,
        radius: state.radius,
      }),
      onRehydrateStorage: () => (state) => {
        state?.syncDocumentTheme()
      },
    }
  )
)

/**
 * Applies persisted or default theme preferences immediately before mounting React.
 */
export function hydrateThemeDocument(): void {
  useThemeStore.getState().syncDocumentTheme()
}

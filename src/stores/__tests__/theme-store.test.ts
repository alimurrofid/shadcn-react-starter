import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_COLOR_MODE } from '@/constants/app'
import { THEME_STORAGE_KEY } from '@/constants/themes'
import { hydrateThemeDocument, useThemeStore } from '../theme-store'

describe('useThemeStore', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.className = ''
    document.documentElement.style.cssText = ''
    useThemeStore.getState().resetTheme()
  })

  afterEach(() => {
    window.localStorage.clear()
    useThemeStore.getState().resetTheme()
  })

  it('applies preset theme, radius, and colorMode to documentElement', () => {
    useThemeStore.getState().setTheme('blue')
    useThemeStore.getState().setColorMode('light')
    useThemeStore.getState().setRadius(0.75)

    expect(document.documentElement.classList.contains('theme-blue')).toBe(true)
    expect(document.documentElement.classList.contains('light')).toBe(true)
    expect(document.documentElement.style.getPropertyValue('--radius')).toBe(
      '0.75rem'
    )

    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    expect(saved).toContain('"theme":"blue"')
    expect(saved).toContain('"colorMode":"light"')
    expect(saved).toContain('"radius":0.75')
  })

  it('resets back to default preset, dark color mode, and 0.625rem radius', () => {
    useThemeStore.getState().setTheme('violet')
    useThemeStore.getState().setColorMode('light')
    useThemeStore.getState().setRadius(1)

    useThemeStore.getState().resetTheme()
    hydrateThemeDocument()

    expect(useThemeStore.getState().theme).toBe('default')
    expect(useThemeStore.getState().colorMode).toBe(DEFAULT_COLOR_MODE)
    expect(document.documentElement.classList.contains('theme-violet')).toBe(
      false
    )
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.style.getPropertyValue('--radius')).toBe(
      '0.625rem'
    )
  })
})

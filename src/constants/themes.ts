export const THEME_STORAGE_KEY = 'app-theme' as const
export const SIDEBAR_STORAGE_KEY = 'app-sidebar-config' as const

export const THEME_PRESETS = [
  { name: 'default', label: 'Default', swatch: '#18181b' },
  { name: 'red', label: 'Red', swatch: '#ef4444' },
  { name: 'rose', label: 'Rose', swatch: '#f43f5e' },
  { name: 'orange', label: 'Orange', swatch: '#f97316' },
  { name: 'green', label: 'Green', swatch: '#22c55e' },
  { name: 'blue', label: 'Blue', swatch: '#3b82f6' },
  { name: 'yellow', label: 'Yellow', swatch: '#eab308' },
  { name: 'violet', label: 'Violet', swatch: '#8b5cf6' },
] as const

export type ThemePreset = (typeof THEME_PRESETS)[number]['name']

export const RADIUS_OPTIONS = [0, 0.25, 0.5, 0.625, 0.75, 1] as const
export type ThemeRadius = (typeof RADIUS_OPTIONS)[number]

export const COLOR_MODES = ['light', 'dark', 'system'] as const
export type ColorMode = (typeof COLOR_MODES)[number]
export type ResolvedColorMode = 'light' | 'dark'

export const MENU_MODES = ['hover', 'collapsible', 'stacked'] as const
export type MenuMode = (typeof MENU_MODES)[number]

export const SIDEBAR_VARIANTS = ['inset', 'sidebar', 'floating'] as const
export type SidebarVariant = (typeof SIDEBAR_VARIANTS)[number]

export type SidebarCollapsible = 'offcanvas' | 'icon' | 'none'

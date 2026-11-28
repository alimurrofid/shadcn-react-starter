import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  type MenuMode,
  SIDEBAR_STORAGE_KEY,
  type SidebarCollapsible,
  type SidebarVariant,
} from '@/constants/themes'

export const DEFAULT_MENU_MODE: MenuMode = 'collapsible'
export const DEFAULT_SIDEBAR_VARIANT: SidebarVariant = 'inset'
export const DEFAULT_SIDEBAR_COLLAPSIBLE: SidebarCollapsible = 'icon'

interface SidebarConfigStoreState {
  menuMode: MenuMode
  variant: SidebarVariant
  collapsible: SidebarCollapsible
  setMenuMode: (menuMode: MenuMode) => void
  setVariant: (variant: SidebarVariant) => void
  setCollapsible: (collapsible: SidebarCollapsible) => void
  resetSidebarConfig: () => void
}

export const useSidebarConfigStore = create<SidebarConfigStoreState>()(
  persist(
    (set) => ({
      menuMode: DEFAULT_MENU_MODE,
      variant: DEFAULT_SIDEBAR_VARIANT,
      collapsible: DEFAULT_SIDEBAR_COLLAPSIBLE,

      setMenuMode: (menuMode) => {
        set((state) => ({
          menuMode,
          collapsible:
            menuMode === 'collapsible' || menuMode === 'hover'
              ? 'icon'
              : state.collapsible,
        }))
      },

      setVariant: (variant) => set({ variant }),

      setCollapsible: (collapsible) => set({ collapsible }),

      resetSidebarConfig: () =>
        set({
          menuMode: DEFAULT_MENU_MODE,
          variant: DEFAULT_SIDEBAR_VARIANT,
          collapsible: DEFAULT_SIDEBAR_COLLAPSIBLE,
        }),
    }),
    {
      name: SIDEBAR_STORAGE_KEY,
      partialize: (state) => ({
        menuMode: state.menuMode,
        variant: state.variant,
        collapsible: state.collapsible,
      }),
    }
  )
)

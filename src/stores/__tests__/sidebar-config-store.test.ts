import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SIDEBAR_STORAGE_KEY } from '@/constants/themes'

describe('useSidebarConfigStore', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.resetModules()
  })

  afterEach(() => {
    window.localStorage.clear()
  })

  it('migrates persisted vercel menuMode to stacked', async () => {
    window.localStorage.setItem(
      SIDEBAR_STORAGE_KEY,
      JSON.stringify({
        state: {
          menuMode: 'vercel',
          variant: 'floating',
          collapsible: 'icon',
        },
        version: 0,
      })
    )

    const { useSidebarConfigStore } = await import('../sidebar-config-store')
    await useSidebarConfigStore.persist.rehydrate()

    expect(useSidebarConfigStore.getState().menuMode).toBe('stacked')
    expect(useSidebarConfigStore.getState().variant).toBe('floating')
    expect(useSidebarConfigStore.getState().collapsible).toBe('icon')
  })
})

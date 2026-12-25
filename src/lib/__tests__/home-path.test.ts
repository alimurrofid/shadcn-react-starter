import { describe, expect, it } from 'vitest'
import { HOME_FALLBACK_PATH, resolveHomePath } from '../home-path'

function checkerWith(permissions: string[]) {
  return {
    hasPermission: (permission: string) => permissions.includes(permission),
  }
}

describe('resolveHomePath', () => {
  it('prefers dashboard when the user can view it', () => {
    expect(resolveHomePath(checkerWith(['dashboard.view']))).toBe('/dashboard')
  })

  it('falls through to the first accessible module', () => {
    expect(
      resolveHomePath(checkerWith(['products.view', 'settings.roles.view']))
    ).toBe('/products')
  })

  it('resolves later settings modules by candidate order', () => {
    expect(
      resolveHomePath(
        checkerWith([
          'settings.menus.view',
          'settings.user-access.view',
          'settings.roles.view',
        ])
      )
    ).toBe('/settings/roles')
  })

  it('falls back to profile when no module permission is available', () => {
    const fallback = resolveHomePath(checkerWith([]))
    expect(fallback).toBe('/settings/profile')
    expect(fallback).toBe(HOME_FALLBACK_PATH)
  })
})

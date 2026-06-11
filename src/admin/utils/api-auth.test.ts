// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AUTH_COOKIE_KEY } from '../../shared/api/config.ts'
import { enableLocalDevAuth, isAuthenticated, isLocalDevAuthAllowed, logout } from './api.ts'

const storage = vi.hoisted(() => {
  const values = new Map<string, string>()

  return {
    clear: () => values.clear(),
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    removeItem: vi.fn((key: string) => {
      values.delete(key)
    }),
    setItem: vi.fn((key: string, value: string) => {
      values.set(key, value)
    }),
  }
})

describe('admin auth helpers', () => {
  const cookieWrites: string[] = []

  beforeEach(() => {
    cookieWrites.length = 0
    storage.clear()
    storage.getItem.mockClear()
    storage.removeItem.mockClear()
    storage.setItem.mockClear()
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 204 })))
    vi.stubGlobal('localStorage', storage)
    Object.defineProperty(document, 'cookie', {
      configurable: true,
      get: () => '',
      set: (value: string) => {
        cookieWrites.push(value)
      },
    })
  })

  it('allows the local dev auth shortcut only on local hostnames', () => {
    expect(isLocalDevAuthAllowed('localhost')).toBe(true)
    expect(isLocalDevAuthAllowed('127.0.0.1')).toBe(true)
    expect(isLocalDevAuthAllowed('::1')).toBe(true)
    expect(isLocalDevAuthAllowed('[::1]')).toBe(true)

    expect(isLocalDevAuthAllowed('admin.menggekkd.me')).toBe(false)
    expect(isLocalDevAuthAllowed('menggekkd.me')).toBe(false)
    expect(isLocalDevAuthAllowed('example.com')).toBe(false)
  })

  it('enables a local-only dev token for admin UI inspection', () => {
    expect(enableLocalDevAuth('localhost')).toBe(true)

    expect(storage.setItem).toHaveBeenCalledWith('admin_auth_token', 'dev-local-admin')
    expect(cookieWrites).toContain(`${AUTH_COOKIE_KEY}=1; domain=.menggekkd.me; path=/; max-age=86400; SameSite=Lax; Secure`)
    expect(isAuthenticated()).toBe(true)
  })

  it('refuses to enable the dev token away from localhost', () => {
    expect(enableLocalDevAuth('admin.menggekkd.me')).toBe(false)

    expect(storage.setItem).not.toHaveBeenCalled()
    expect(isAuthenticated()).toBe(false)
  })

  it('clears the local dev token through the standard logout path', () => {
    expect(enableLocalDevAuth('localhost')).toBe(true)

    logout()

    expect(storage.removeItem).toHaveBeenCalledWith('admin_auth_token')
    expect(cookieWrites).toContain(`${AUTH_COOKIE_KEY}=; domain=.menggekkd.me; path=/; max-age=0; SameSite=Lax; Secure`)
    expect(isAuthenticated()).toBe(false)
  })
})

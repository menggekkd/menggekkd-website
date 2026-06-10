// @vitest-environment node

import { describe, expect, it, vi } from 'vitest'

describe('i18n browser global guards', () => {
  it('can be imported and updated without browser globals', async () => {
    vi.resetModules()

    const mod = await import('./i18n.ts')

    expect(mod.getLang()).toBe('en')
    expect(() => mod.setLang('zh')).not.toThrow()
    expect(mod.getLang()).toBe('zh')
  })
})

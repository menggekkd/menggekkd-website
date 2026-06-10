import { resolve } from 'path'
import { describe, expect, it } from 'vitest'
import config from '../../vite.config.ts'

describe('single Pages build contract', () => {
  it('builds admin and docs as path-based entries inside the main Pages output', () => {
    const input = config.build?.rollupOptions?.input as Record<string, string>

    expect(input.admin).toBe(resolve(__dirname, '../../admin/index.html'))
    expect(input.docs).toBe(resolve(__dirname, '../../docs/index.html'))
  })

  it('does not expose a root admin.html entry in the main site output', () => {
    const input = config.build?.rollupOptions?.input as Record<string, string>

    expect(Object.values(input)).not.toContain(resolve(__dirname, '../../admin.html'))
  })
})

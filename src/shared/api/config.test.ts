import { describe, expect, it } from 'vitest'
import { resolveApiBase } from './config.ts'

describe('resolveApiBase', () => {
  it('uses same-origin API paths in production', () => {
    expect(resolveApiBase({ prod: true })).toBe('')
  })

  it('keeps Wrangler dev as the default API during local development', () => {
    expect(resolveApiBase({ prod: false })).toBe('http://localhost:8787')
  })

  it('allows local development to override the API endpoint explicitly', () => {
    expect(resolveApiBase({ prod: false, explicitBase: 'http://127.0.0.1:8787' })).toBe('http://127.0.0.1:8787')
  })
})

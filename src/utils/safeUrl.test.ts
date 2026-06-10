import { describe, expect, it } from 'vitest'
import { getSafeNavigationUrl, isSameSiteNavigationUrl } from './safeUrl.ts'

const baseHref = 'https://menggekkd.me/redirect'

describe('safe URL helpers', () => {
  it('rejects script-bearing and unsupported navigation targets', () => {
    expect(getSafeNavigationUrl('javascript:alert(1)', baseHref)).toBeNull()
    expect(getSafeNavigationUrl('data:text/html,<script>alert(1)</script>', baseHref)).toBeNull()
    expect(getSafeNavigationUrl('mailto:test@example.com', baseHref)).toBeNull()
  })

  it('allows https external targets and normalizes same-origin paths', () => {
    expect(getSafeNavigationUrl('https://example.com/path?q=1', baseHref)).toBe('https://example.com/path?q=1')
    expect(getSafeNavigationUrl('/works/videos', baseHref)).toBe('/works/videos')
  })

  it('identifies only project hosts as same-site navigation', () => {
    expect(isSameSiteNavigationUrl('/works/videos', baseHref)).toBe(true)
    expect(isSameSiteNavigationUrl('/docs/blog/post', baseHref)).toBe(true)
    expect(isSameSiteNavigationUrl('https://preview.example.test/about', 'https://preview.example.test/current')).toBe(true)
    expect(isSameSiteNavigationUrl('https://docs.menggekkd.me/blog/post', baseHref)).toBe(false)
    expect(isSameSiteNavigationUrl('https://example.com/', baseHref)).toBe(false)
  })
})

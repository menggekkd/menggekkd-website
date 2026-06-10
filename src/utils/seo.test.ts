// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest'
import { updateSEO } from './seo.ts'

vi.mock('../data/i18n.ts', () => ({
  getLang: () => 'en',
}))

describe('updateSEO', () => {
  afterEach(() => {
    document.head.innerHTML = ''
    document.body.innerHTML = ''
    window.history.replaceState(null, '', '/')
  })

  it('builds canonical URLs from site-relative paths', () => {
    updateSEO({ title: '3D Works', canonicalPath: '/works/3d' })

    expect(document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href).toBe('https://menggekkd.me/works/3d')
    expect(document.querySelector<HTMLMetaElement>('meta[property="og:url"]')?.content).toBe('https://menggekkd.me/works/3d')
  })

  it('does not double-prefix absolute canonical URLs', () => {
    updateSEO({ title: 'Docs', canonicalPath: 'https://menggekkd.me/docs/intro' })

    expect(document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href).toBe('https://menggekkd.me/docs/intro')
    expect(document.querySelector<HTMLMetaElement>('meta[property="og:url"]')?.content).toBe('https://menggekkd.me/docs/intro')
  })

  it('does not double-prefix absolute social image URLs', () => {
    updateSEO({ image: 'https://cdn.example.com/social.webp' })

    expect(document.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content).toBe('https://cdn.example.com/social.webp')
    expect(document.querySelector<HTMLMetaElement>('meta[name="twitter:image"]')?.content).toBe('https://cdn.example.com/social.webp')
  })
})

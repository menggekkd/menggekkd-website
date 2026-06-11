import { dirname, resolve } from 'path'
import { existsSync, readdirSync, readFileSync } from 'fs'
import { describe, expect, it } from 'vitest'
import config, { SITEMAP_DYNAMIC_ROUTES } from '../../vite.config.ts'

const htmlEntryRoutes: Record<string, string> = {
  main: '/',
  portfolio: '/portfolio',
  about: '/about',
  contact: '/contact',
  illustrations: '/works/illustrations',
  '3d': '/works/3d',
  videos: '/works/videos',
}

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

  it('does not duplicate static MPA routes as manual sitemap dynamic routes', () => {
    const input = config.build?.rollupOptions?.input as Record<string, string>
    const builtRoutes = Object.keys(input)
      .map(name => htmlEntryRoutes[name])
      .filter((route): route is string => Boolean(route))
    const duplicateRoutes = SITEMAP_DYNAMIC_ROUTES.filter(route => builtRoutes.includes(route))

    expect(new Set(SITEMAP_DYNAMIC_ROUTES).size).toBe(SITEMAP_DYNAMIC_ROUTES.length)
    expect(duplicateRoutes).toEqual([])
  })

  it('keeps crawler-readable social metadata in works page HTML', () => {
    const files = [
      '../../works/illustrations.html',
      '../../works/3d.html',
      '../../works/videos.html',
    ]

    for (const file of files) {
      const html = readFileSync(resolve(__dirname, file), 'utf8')

      expect(html).toContain('<meta property="og:type" content="website" />')
      expect(html).toContain('<meta property="og:image" content="https://menggekkd.me/social-preview.webp" />')
      expect(html).toContain('<meta property="og:site_name" content="MengGe_KKD" />')
      expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />')
      expect(html).toContain('<meta name="twitter:image" content="https://menggekkd.me/social-preview.webp" />')
      expect(html).toContain('<meta name="twitter:site" content="@MengGekkd" />')
    }
  })

  it('keeps relative CSS asset URLs resolvable at build time', () => {
    const stylesDir = resolve(__dirname, 'styles')
    const cssFiles = readdirSync(stylesDir)
      .filter(file => file.endsWith('.css'))
      .map(file => resolve(stylesDir, file))

    const missingAssetUrls: string[] = []
    const relativeUrlPattern = /url\((['"]?)(\.\.?\/[^'")]+)\1\)/g

    for (const file of cssFiles) {
      const css = readFileSync(file, 'utf8')
      for (const match of css.matchAll(relativeUrlPattern)) {
        const assetPath = resolve(dirname(file), match[2])
        if (!existsSync(assetPath)) {
          missingAssetUrls.push(`${file}: ${match[2]}`)
        }
      }
    }

    expect(missingAssetUrls).toEqual([])
  })
})

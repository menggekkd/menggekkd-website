import { describe, expect, it } from 'vitest'
import { parseDocsRoute } from './routing.ts'

describe('parseDocsRoute', () => {
  it('parses the path-based docs homepage', () => {
    expect(parseDocsRoute('/docs')).toEqual({ kind: 'home', section: '', slug: '' })
    expect(parseDocsRoute('/docs/')).toEqual({ kind: 'home', section: '', slug: '' })
  })

  it('keeps the legacy docs-domain root route for local previews', () => {
    expect(parseDocsRoute('/')).toEqual({ kind: 'home', section: '', slug: '' })
    expect(parseDocsRoute('')).toEqual({ kind: 'home', section: '', slug: '' })
  })

  it('parses section listing routes', () => {
    expect(parseDocsRoute('/docs/docs')).toEqual({ kind: 'section', section: 'docs', slug: '' })
    expect(parseDocsRoute('/docs/blog/')).toEqual({ kind: 'section', section: 'blog', slug: '' })
  })

  it('parses the search route separately from document slugs', () => {
    expect(parseDocsRoute('/docs/search')).toEqual({ kind: 'search', section: '', slug: '' })
  })

  it('parses backward-compatible one-segment document routes', () => {
    expect(parseDocsRoute('/docs/getting-started')).toEqual({ kind: 'document', section: '', slug: 'getting-started' })
  })

  it('parses section-aware document routes with nested slugs', () => {
    expect(parseDocsRoute('/docs/blog/2026/week-01')).toEqual({ kind: 'document', section: 'blog', slug: '2026/week-01' })
  })

  it('treats unknown first segments as document slugs when more path remains', () => {
    expect(parseDocsRoute('/docs/unknown/path')).toEqual({ kind: 'document', section: 'unknown', slug: 'path' })
  })
})

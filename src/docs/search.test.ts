import { describe, expect, it } from 'vitest'
import { buildSearchHref, getSearchSectionCounts, searchDocs, type SearchableDoc } from './search.ts'

describe('searchDocs', () => {
  it('matches title, slug, and summary case-insensitively', () => {
    const docs = createDocs()

    expect(searchDocs(docs, 'render').map(doc => doc.slug)).toEqual(['render-pipeline'])
    expect(searchDocs(docs, 'CHARACTER').map(doc => doc.slug)).toEqual(['character-sheet'])
    expect(searchDocs(docs, 'release').map(doc => doc.slug)).toEqual(['weekly-notes'])
  })

  it('filters by section before matching text', () => {
    const docs = createDocs()

    expect(searchDocs(docs, 'render', 'docs').map(doc => doc.slug)).toEqual(['render-pipeline'])
    expect(searchDocs(docs, 'render', 'blog').map(doc => doc.slug)).toEqual([])
  })

  it('keeps the existing empty-query behavior for counts', () => {
    const docs = createDocs()

    expect(searchDocs(docs, '').map(doc => doc.slug)).toEqual(['render-pipeline', 'weekly-notes', 'character-sheet'])
  })
})

describe('getSearchSectionCounts', () => {
  it('returns counts for every known section', () => {
    const counts = getSearchSectionCounts(createDocs(), 'render', ['docs', 'blog', 'wiki'])

    expect(counts).toEqual([
      { id: 'docs', count: 1 },
      { id: 'blog', count: 0 },
      { id: 'wiki', count: 0 },
    ])
  })
})

describe('buildSearchHref', () => {
  it('builds the search URL with query and section when present', () => {
    expect(buildSearchHref({ query: 'render pass', section: 'docs' })).toBe('/docs/search?q=render+pass&section=docs')
  })

  it('omits empty query and section parameters', () => {
    expect(buildSearchHref({ query: '', section: '' })).toBe('/docs/search')
    expect(buildSearchHref({ query: '', section: 'blog' })).toBe('/docs/search?section=blog')
  })
})

function createDocs(): SearchableDoc[] {
  return [
    {
      slug: 'render-pipeline',
      section: 'docs',
      meta: {
        title: { en: 'Render Pipeline', zh: '渲染流程' },
        summary: { en: 'Lighting and compositing notes', zh: '灯光与合成笔记' },
      },
    },
    {
      slug: 'weekly-notes',
      section: 'blog',
      meta: {
        title: 'Weekly Notes',
        summary: 'Release planning',
      },
    },
    {
      slug: 'character-sheet',
      section: 'wiki',
      meta: {
        title: { en: 'Character Sheet', zh: '角色设定' },
        summary: '',
      },
    },
  ]
}

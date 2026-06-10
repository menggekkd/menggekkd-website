import type { DocsSection } from './routing.ts'

type LocalizedText = string | { en?: string; zh?: string }

import { buildDocsPath } from './routing.ts'

export interface SearchableDoc {
  slug: string
  section: string
  meta: {
    title?: LocalizedText
    summary?: LocalizedText
  }
}

export interface SearchSectionCount {
  id: DocsSection | string
  count: number
}

export interface SearchHrefOptions {
  query: string
  section: string
}

function textValue(value: LocalizedText | undefined): string {
  if (!value) return ''
  return typeof value === 'string' ? value : value.en || ''
}

export function searchDocs<TDoc extends SearchableDoc>(docs: TDoc[], query: string, section = ''): TDoc[] {
  const lower = query.toLowerCase()
  return docs.filter(doc => {
    if (section && doc.section !== section) return false
    const title = textValue(doc.meta.title)
    const summary = textValue(doc.meta.summary)
    return title.toLowerCase().includes(lower) ||
      doc.slug.toLowerCase().includes(lower) ||
      summary.toLowerCase().includes(lower)
  })
}

export function getSearchSectionCounts<TDoc extends SearchableDoc>(
  docs: TDoc[],
  query: string,
  sections: readonly string[],
): SearchSectionCount[] {
  return sections.map(section => ({
    id: section,
    count: searchDocs(docs, query, section).length,
  }))
}

export function buildSearchHref({ query, section }: SearchHrefOptions): string {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  if (section) params.set('section', section)
  const qs = params.toString()
  return `${buildDocsPath('search')}${qs ? `?${qs}` : ''}`
}

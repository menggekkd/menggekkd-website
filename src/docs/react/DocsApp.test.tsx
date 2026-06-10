// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DocsApp } from './DocsApp.tsx'
import type { PublicDocument } from '../../shared/content/publicContent.ts'

const langState = vi.hoisted(() => ({ lang: 'en' }))

const contentMocks = vi.hoisted(() => ({
  fetchPublicDocument: vi.fn(),
  fetchDocFolders: vi.fn(),
  getPublicDocument: vi.fn(),
  getPublicDocuments: vi.fn(),
  initPublicContent: vi.fn(async () => undefined),
  publicDocumentToIDocumentData: vi.fn(),
}))

vi.mock('../../data/i18n.ts', () => ({
  getLang: vi.fn(() => langState.lang),
  setLang: vi.fn((lang: 'en' | 'zh') => {
    langState.lang = lang
  }),
  getLocalized: vi.fn((value?: string | { en?: string; zh?: string }) => {
    if (!value) return ''
    if (typeof value === 'string') return value
    return value[langState.lang as 'en' | 'zh'] || value.en || value.zh || ''
  }),
}))

vi.mock('../../shared/content/publicContent.ts', () => ({
  fetchPublicDocument: contentMocks.fetchPublicDocument,
  fetchDocFolders: contentMocks.fetchDocFolders,
  getPublicDocument: contentMocks.getPublicDocument,
  getPublicDocuments: contentMocks.getPublicDocuments,
  initPublicContent: contentMocks.initPublicContent,
  publicDocumentToIDocumentData: contentMocks.publicDocumentToIDocumentData,
}))

vi.mock('../i18n.ts', () => ({
  t: vi.fn((key: string, vars?: Record<string, string>) => {
    const strings: Record<string, string> = {
      'home.title': `${langState.lang} docs home`,
      'home.subtitle': 'Knowledge base',
      'home.search': 'Search docs',
      'home.sections': 'Sections',
      'home.recent': 'Recent Updates',
      'home.emptyTitle': 'Nothing here',
      'home.emptyDesc': 'No public docs',
      'home.footer': 'Footer HTML',
      'home.docsAcross': 'across',
      'home.docsAcrossSuffix': 'sections',
      'nav.home': 'Docs Home',
      'folder.title': 'Folders',
      'folder.allDocs': 'All Documents',
      'folder.allPosts': 'All Posts',
      'folder.uncategorized': 'Uncategorized',
      'list.emptyTitle': 'Nothing here',
      'list.emptyDesc': 'No docs in {section}',
      'list.search': 'Search in {section}',
      'blog.subtitle': 'Blog subtitle',
      'wiki.subtitle': 'Wiki subtitle',
      'lab.subtitle': 'Lab subtitle',
      'lab.status.done': 'Complete',
      'lab.status.wip': 'WIP',
      'projects.subtitle': 'Projects subtitle',
      'search.all': 'All',
      'search.placeholder': 'Search all',
      'search.resultFor': 'result for',
      'search.resultsFor': 'results for',
      'search.in': 'in',
      'search.noQuery': 'Search the Knowledge Base',
      'search.noQueryDesc': 'Type a query',
      'search.noResults': 'No results found',
      'search.noResultsDesc': 'Try different keywords',
      'error.notFound': 'does not exist.',
      'error.back': 'Back to site',
      'unit.document': 'document',
      'unit.documents': 'documents',
      'unit.doc': 'doc',
      'unit.docs': 'docs',
      'unit.post': 'post',
      'unit.posts': 'posts',
      'unit.entry': 'entry',
      'unit.entries': 'entries',
      'unit.project': 'project',
      'unit.projects': 'projects',
    }
    let text = strings[key] || key
    if (vars) {
      for (const [name, value] of Object.entries(vars)) {
        text = text.replace(`{${name}}`, value)
      }
    }
    return text
  }),
  sectionLabel: vi.fn((section: string) => ({ docs: 'Docs', blog: 'Blog', wiki: 'Wiki', lab: 'Lab', projects: 'Projects' }[section] || section)),
  sectionDesc: vi.fn((section: string) => `${section} desc`),
  unitLabel: vi.fn((key: string, count: number) => count === 1 ? key : `${key}s`),
}))

describe('DocsApp', () => {
  let host: HTMLElement
  let root: Root

  beforeEach(() => {
    ;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    class MockIntersectionObserver {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    }
    Object.defineProperty(window, 'IntersectionObserver', {
      configurable: true,
      value: MockIntersectionObserver,
    })
    Object.defineProperty(globalThis, 'IntersectionObserver', {
      configurable: true,
      value: MockIntersectionObserver,
    })
    document.body.innerHTML = '<div id="host"></div>'
    host = document.querySelector<HTMLElement>('#host')!
    root = createRoot(host)
    langState.lang = 'en'
    contentMocks.getPublicDocuments.mockReturnValue(createDocs())
    contentMocks.getPublicDocument.mockImplementation((slug: string) => createDocs().find(doc => doc.slug === slug))
    contentMocks.fetchPublicDocument.mockResolvedValue(null)
    contentMocks.publicDocumentToIDocumentData.mockImplementation((doc: PublicDocument, lang: 'en' | 'zh') => ({
      meta: {
        title: { en: `${doc.meta.title} ${lang}`, zh: `${doc.meta.title} ${lang}` },
        summary: { en: doc.meta.summary, zh: doc.meta.summary },
        date: doc.meta.date,
      },
      content: {
        en: '<h2 id="overview">Overview</h2><p>English body</p>',
        zh: '<h2 id="overview">Overview</h2><p>Chinese body</p>',
      },
      seo: {
        enabled: true,
        title: { en: doc.meta.title, zh: doc.meta.title },
        description: { en: doc.meta.summary, zh: doc.meta.summary },
      },
    }))
    contentMocks.fetchDocFolders.mockResolvedValue(createFolders())
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('renders the home route with public documents only and rerenders on language changes', async () => {
    await act(async () => {
      root.render(<DocsApp route={{ kind: 'home', section: '', slug: '' }} searchParams={new URLSearchParams()} />)
    })

    expect(host.querySelector('.dp-hero-title')?.textContent).toBe('en docs home')
    expect(host.querySelector('.dp-section-count')?.textContent).toContain('3 documents across 3 sections')
    expect([...host.querySelectorAll<HTMLAnchorElement>('.dp-recent-card')].map(card => card.getAttribute('href'))).toEqual([
      '/docs/intro',
      '/docs/blog/devlog',
      '/docs/wiki/character',
    ])

    langState.lang = 'zh'
    await act(async () => {
      window.dispatchEvent(new CustomEvent('language-changed', { detail: { lang: 'zh' } }))
    })

    expect(host.querySelector('.dp-hero-title')?.textContent).toBe('zh docs home')
  })

  it('renders search routes from URLSearchParams', async () => {
    await act(async () => {
      root.render(<DocsApp route={{ kind: 'search', section: '', slug: '' }} searchParams={new URLSearchParams('q=render&section=blog')} />)
    })

    expect(host.querySelector<HTMLInputElement>('#dp-search-input-lg')?.value).toBe('render')
    expect(host.querySelector('.dp-filter-chip.is-active')?.getAttribute('data-section')).toBe('blog')
    expect(host.querySelector<HTMLAnchorElement>('.dp-search-result-card')?.getAttribute('href')).toBe('/docs/blog/devlog')
  })

  it('fetches section folders and renders section routes', async () => {
    await act(async () => {
      root.render(<DocsApp route={{ kind: 'section', section: 'docs', slug: '' }} searchParams={new URLSearchParams()} />)
    })

    await act(async () => {
      await Promise.resolve()
    })

    expect(contentMocks.fetchDocFolders).toHaveBeenCalledWith('docs')
    expect(host.querySelector('.dp-docs-layout')).toBeInstanceOf(HTMLElement)
    expect(host.querySelectorAll('.dp-doc-card')).toHaveLength(1)
    expect(host.querySelector('.dp-sidebar-folder-link')?.textContent).toContain('Guides')
  })

  it('renders document routes inside the docs React app', async () => {
    await act(async () => {
      root.render(<DocsApp route={{ kind: 'document', section: 'docs', slug: 'intro' }} searchParams={new URLSearchParams()} />)
    })

    await act(async () => {
      await Promise.resolve()
    })

    expect(contentMocks.getPublicDocument).toHaveBeenCalledWith('intro')
    expect(contentMocks.publicDocumentToIDocumentData).toHaveBeenCalledWith(
      expect.objectContaining({ slug: 'intro' }),
      'en',
    )
    expect(host.querySelector('.doc-shell')).toBeInstanceOf(HTMLElement)
    expect(host.querySelector('.doc-back-nav')?.textContent).toContain('Docs')
    expect(host.querySelector('.doc-title')?.textContent).toBe('Intro en')
    expect(host.querySelector('.markdown-body')?.innerHTML).toContain('English body')

    langState.lang = 'zh'
    await act(async () => {
      window.dispatchEvent(new CustomEvent('language-changed', { detail: { lang: 'zh' } }))
    })

    expect(contentMocks.publicDocumentToIDocumentData).toHaveBeenLastCalledWith(
      expect.objectContaining({ slug: 'intro' }),
      'zh',
    )
    expect(host.querySelector('.doc-title')?.textContent).toBe('Intro zh')
  })

  it('renders a not-found state for missing document routes', async () => {
    contentMocks.getPublicDocument.mockReturnValue(undefined)
    contentMocks.fetchPublicDocument.mockResolvedValue(null)

    await act(async () => {
      root.render(<DocsApp route={{ kind: 'document', section: 'docs', slug: 'missing' }} searchParams={new URLSearchParams()} />)
    })

    await act(async () => {
      await Promise.resolve()
    })

	    expect(contentMocks.fetchPublicDocument).toHaveBeenCalledWith('missing')
	    expect(host.querySelector('.docs-state')?.textContent).toContain('"missing" does not exist.')
	    expect(host.querySelector<HTMLAnchorElement>('.docs-state a')?.getAttribute('href')).toBe('/docs')
	  })

  it('does not render a document from a different section when the route is section-scoped', async () => {
    contentMocks.publicDocumentToIDocumentData.mockClear()
    contentMocks.getPublicDocument.mockImplementation((slug: string) => createDocs().find(doc => doc.slug === slug))
    contentMocks.fetchPublicDocument.mockResolvedValue(createDoc('devlog', 'blog', 'Render Devlog', '2026-01-02', 'public'))

    await act(async () => {
      root.render(<DocsApp route={{ kind: 'document', section: 'wiki', slug: 'devlog' }} searchParams={new URLSearchParams()} />)
    })

    await act(async () => {
      await Promise.resolve()
    })

    expect(contentMocks.publicDocumentToIDocumentData).not.toHaveBeenCalled()
    expect(host.querySelector('.docs-state')?.textContent).toContain('"devlog" does not exist.')
  })
})

function createDocs(): PublicDocument[] {
  return [
    createDoc('intro', 'docs', 'Intro', '2026-01-03', 'public', { folders: ['guides'] }),
    createDoc('devlog', 'blog', 'Render Devlog', '2026-01-02', 'public'),
    createDoc('character', 'wiki', 'Character', '2026-01-01', 'public'),
    createDoc('private-doc', 'docs', 'Private', '2026-01-04', 'private'),
  ]
}

function createDoc(
  slug: string,
  section: string,
  title: string,
  date: string,
  visibility: PublicDocument['visibility'],
  overrides: Partial<PublicDocument> = {},
): PublicDocument {
  return {
    slug,
    section,
    visibility,
    folders: [],
    createdAt: `${date}T00:00:00.000Z`,
    updatedAt: `${date}T00:00:00.000Z`,
    rawContent: { en: '', zh: '' },
    seo: {
      enabled: false,
      title: { en: title, zh: title },
      description: { en: '', zh: '' },
    },
    meta: {
      title,
      summary: `${title} summary`,
      date,
    },
    ...overrides,
  } as PublicDocument
}

function createFolders() {
  return [
    {
      id: 'guides',
      section: 'docs',
      name: 'Guides',
      parentId: null,
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ]
}

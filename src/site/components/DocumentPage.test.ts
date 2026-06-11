// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, createElement } from 'react'
import type { IDocumentData } from '../../data/document.ts'
import { mountReactRoot } from '../../shared/react/mountReactRoot.tsx'
import { initDocumentPage, renderDocumentPageContent } from './DocumentPage.ts'
import { DocumentPageIsland } from './DocumentPageIsland.tsx'
import { setupCodeBlockCopy } from '../../utils/codeCopy.ts'

const observerInstances: TestIntersectionObserver[] = []

vi.mock('../../data/i18n.ts', () => ({
  getLang: vi.fn(() => 'en'),
  getLocalized: vi.fn((value: string | { en?: string; zh?: string }) => {
    if (typeof value === 'string') return value
    return value.en ?? value.zh ?? ''
  }),
}))

vi.mock('../../docs/i18n.ts', () => ({
  sectionLabel: vi.fn((section: string) => section),
  t: vi.fn((key: string) => key),
}))

const headerMocks = vi.hoisted(() => ({
  mountHeader: vi.fn(),
}))

const footerMocks = vi.hoisted(() => ({
  mountFooter: vi.fn(),
}))

const seoMocks = vi.hoisted(() => ({
  updateSEO: vi.fn(),
}))

vi.mock('./Header.ts', () => headerMocks)

vi.mock('./Footer.ts', () => footerMocks)

vi.mock('../../utils/seo.ts', () => seoMocks)

vi.mock('../../utils/codeCopy.ts', () => ({
  setupCodeBlockCopy: vi.fn(),
}))

class TestIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null
  readonly rootMargin = ''
  readonly scrollMargin = ''
  readonly thresholds: ReadonlyArray<number> = []

  disconnect = vi.fn()
  observe = vi.fn()
  takeRecords = vi.fn((): IntersectionObserverEntry[] => [])
  unobserve = vi.fn()

  constructor() {
    observerInstances.push(this)
  }
}

describe('renderDocumentPageContent', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"><p>react-owned shell</p></div><div id="target"></div>'
    vi.stubGlobal('IntersectionObserver', TestIntersectionObserver)
    observerInstances.length = 0
    seoMocks.updateSEO.mockClear()
    vi.mocked(setupCodeBlockCopy).mockClear()
  })

  it('renders document content into the provided container without clearing #app', async () => {
    const target = document.querySelector<HTMLElement>('#target')!
    let cleanup = () => {}

    await act(async () => {
      cleanup = renderDocumentPageContent(target, createDocumentData())
    })

    expect(document.querySelector('#app')?.textContent).toContain('react-owned shell')
    expect(target.querySelector('.doc-shell')).not.toBeNull()
    expect(target.querySelector('.doc-title')?.textContent).toBe('Test Document')
    expect(target.querySelector('.markdown-body h2')?.textContent).toBe('Section')
    expect(target.querySelector('.doc-toc-link')?.textContent).toBe('Section')
    expect(seoMocks.updateSEO).toHaveBeenCalledWith({
      title: 'Test Document',
      description: 'A test document.',
      canonicalPath: '/test-document',
      type: 'article',
      image: undefined,
    })
    expect(setupCodeBlockCopy).toHaveBeenCalledWith(target.querySelector('.markdown-body'))

    await act(async () => {
      cleanup()
    })

    expect(observerInstances[0]?.disconnect).toHaveBeenCalledOnce()
    expect(target.innerHTML).toBe('')
  })

  it('preserves custom meta rendering and section back navigation', async () => {
    const target = document.querySelector<HTMLElement>('#target')!
    const metaRenderer = vi.fn(() => {
      const metaSection = document.createElement('header')
      metaSection.className = 'doc-meta-section custom-meta'
      metaSection.textContent = 'Custom meta'
      return metaSection
    })

    let cleanup = () => {}
    await act(async () => {
      cleanup = renderDocumentPageContent(target, createDocumentData({ seo: undefined }), {
        canonicalPath: '/fallback-canonical',
        metaRenderer,
        section: 'docs',
      })
    })

    const backLinks = Array.from(target.querySelectorAll<HTMLAnchorElement>('.doc-back-btn'))
    expect(backLinks.map(link => link.getAttribute('href'))).toEqual(['/docs', '/docs/docs'])
    expect(target.querySelector('.custom-meta')?.textContent).toBe('Custom meta')
    expect(target.querySelector('.doc-shell')?.children[1]).toBe(target.querySelector('.custom-meta'))
    expect(Array.from(target.querySelector('.doc-shell')?.children ?? []).map(child => child.className)).toEqual([
      'doc-back-nav',
      'doc-meta-section custom-meta',
      'doc-section-divider',
      'doc-content-row',
    ])
    expect(metaRenderer).toHaveBeenCalledWith(expect.objectContaining({ title: 'Test Document' }), expect.any(Object))
    expect(seoMocks.updateSEO).toHaveBeenCalledWith({
      title: 'Test Document',
      description: 'A test document.',
      canonicalPath: '/fallback-canonical',
      type: 'article',
      image: undefined,
    })

    await act(async () => {
      cleanup()
    })
  })

  it('does not let an obsolete cleanup clear a newer document render', async () => {
    const target = document.querySelector<HTMLElement>('#target')!
    let cleanupFirst = () => {}
    let cleanupSecond = () => {}

    await act(async () => {
      cleanupFirst = renderDocumentPageContent(target, createDocumentData({
        meta: { title: 'First Document' },
        content: '<h2>First Section</h2>',
      }))
    })

    await act(async () => {
      cleanupSecond = renderDocumentPageContent(target, createDocumentData({
        meta: { title: 'Second Document' },
        content: '<h2>Second Section</h2>',
      }))
    })

    await act(async () => {
      cleanupFirst()
    })

    expect(target.querySelector('.doc-title')?.textContent).toBe('Second Document')

    await act(async () => {
      cleanupSecond()
    })

    expect(target.innerHTML).toBe('')
  })
})

describe('DocumentPageIsland', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="target"></div>'
    vi.stubGlobal('IntersectionObserver', TestIntersectionObserver)
    observerInstances.length = 0
    seoMocks.updateSEO.mockClear()
    vi.mocked(setupCodeBlockCopy).mockClear()
  })

  it('renders the document shell as a React island with TOC, SEO, and code-copy setup', async () => {
    const target = document.querySelector<HTMLElement>('#target')!
    let cleanup = () => {}

    await act(async () => {
      cleanup = mountReactRoot(target, createElement(DocumentPageIsland, {
        data: createDocumentData(),
        canonicalPath: '/fallback',
      }))
    })

    expect(target.querySelector('.doc-shell')).not.toBeNull()
    expect(target.querySelector('.doc-title')?.textContent).toBe('Test Document')
    expect(target.querySelector('.markdown-body h2')?.id).toBe('section')
    expect(target.querySelector('.doc-toc-link')?.getAttribute('href')).toBe('#section')
    expect(setupCodeBlockCopy).toHaveBeenCalledWith(target.querySelector('.markdown-body'))
    expect(seoMocks.updateSEO).toHaveBeenCalledWith({
      title: 'Test Document',
      description: 'A test document.',
      canonicalPath: '/test-document',
      type: 'article',
      image: undefined,
    })

    await act(async () => {
      cleanup()
    })

    expect(observerInstances[0]?.disconnect).toHaveBeenCalledOnce()
  })
})

describe('initDocumentPage', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"><p>old content</p></div>'
    vi.stubGlobal('IntersectionObserver', TestIntersectionObserver)
    observerInstances.length = 0
    headerMocks.mountHeader.mockClear()
    footerMocks.mountFooter.mockClear()
    seoMocks.updateSEO.mockClear()
  })

  it('preserves the standalone document page rendering contract', async () => {
    await act(async () => {
      initDocumentPage(createDocumentData())
    })

    const app = document.querySelector<HTMLElement>('#app')!
    expect(headerMocks.mountHeader).toHaveBeenCalledOnce()
    expect(footerMocks.mountFooter).toHaveBeenCalledOnce()
    expect(app.className).toBe('doc-page')
    expect(app.textContent).not.toContain('old content')
    expect(app.querySelector('.doc-shell')).not.toBeNull()
    expect(app.querySelector('.doc-title')?.textContent).toBe('Test Document')
    expect(app.querySelector('.doc-toc-link')?.textContent).toBe('Section')
    expect(seoMocks.updateSEO).toHaveBeenCalledWith({
      title: 'Test Document',
      description: 'A test document.',
      canonicalPath: '/test-document',
      type: 'article',
      image: undefined,
    })
  })
})

function createDocumentData(overrides: Partial<IDocumentData> = {}): IDocumentData {
  return {
    meta: {
      title: 'Test Document',
      summary: 'A test document.',
      dateLabel: 'Last updated',
      ...overrides.meta,
    },
    content: '<h2>Section</h2><p>Body</p>',
    rawContent: '# Section\n\nBody',
    seo: {
      canonicalPath: '/test-document',
      type: 'article',
    },
    ...overrides,
  }
}

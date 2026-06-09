// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { IDocumentData } from '../data/document.ts'
import { initDocumentPage, renderDocumentPageContent } from './DocumentPage.ts'

const observerInstances: TestIntersectionObserver[] = []

vi.mock('../data/i18n.ts', () => ({
  getLang: vi.fn(() => 'en'),
  getLocalized: vi.fn((value: string | { en?: string; zh?: string }) => {
    if (typeof value === 'string') return value
    return value.en ?? value.zh ?? ''
  }),
}))

vi.mock('../docs/i18n.ts', () => ({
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

vi.mock('../utils/seo.ts', () => seoMocks)

vi.mock('../utils/codeCopy.ts', () => ({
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
  })

  it('renders document content into the provided container without clearing #app', () => {
    const target = document.querySelector<HTMLElement>('#target')!
    const cleanup = renderDocumentPageContent(target, createDocumentData())

    expect(document.querySelector('#app')?.textContent).toContain('react-owned shell')
    expect(target.querySelector('.doc-shell')).not.toBeNull()
    expect(target.querySelector('.doc-title')?.textContent).toBe('Test Document')
    expect(target.querySelector('.markdown-body h2')?.textContent).toBe('Section')

    cleanup()

    expect(observerInstances[0]?.disconnect).toHaveBeenCalledOnce()
    expect(target.innerHTML).toBe('')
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

  it('preserves the standalone document page rendering contract', () => {
    initDocumentPage(createDocumentData())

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

function createDocumentData(): IDocumentData {
  return {
    meta: {
      title: 'Test Document',
      summary: 'A test document.',
      dateLabel: 'Last updated',
    },
    content: '<h2>Section</h2><p>Body</p>',
    rawContent: '# Section\n\nBody',
    seo: {
      canonicalPath: '/test-document',
      type: 'article',
    },
  }
}

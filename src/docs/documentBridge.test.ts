// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { IDocumentData } from '../data/document.ts'
import { initDocumentPage } from '../components/DocumentPage.ts'
import { getLang, setLang } from '../data/i18n.ts'
import {
  fetchPublicDocument,
  getPublicDocument,
  getPublicDocuments,
  publicDocumentToIDocumentData,
  type PublicDocument,
} from '../shared/content/publicContent.ts'
import { renderDocumentRoute } from './documentBridge.ts'

const documentMocks = vi.hoisted(() => ({
  initDocumentPage: vi.fn(),
}))

const i18nMocks = vi.hoisted(() => ({
  getLang: vi.fn(),
  setLang: vi.fn(),
}))

const contentMocks = vi.hoisted(() => ({
  fetchPublicDocument: vi.fn(),
  getPublicDocument: vi.fn(),
  getPublicDocuments: vi.fn(),
  publicDocumentToIDocumentData: vi.fn(),
}))

vi.mock('../components/DocumentPage.ts', () => ({
  initDocumentPage: documentMocks.initDocumentPage,
}))

vi.mock('../data/i18n.ts', () => ({
  getLang: i18nMocks.getLang,
  setLang: i18nMocks.setLang,
}))

vi.mock('../shared/content/publicContent.ts', () => ({
  fetchPublicDocument: contentMocks.fetchPublicDocument,
  getPublicDocument: contentMocks.getPublicDocument,
  getPublicDocuments: contentMocks.getPublicDocuments,
  publicDocumentToIDocumentData: contentMocks.publicDocumentToIDocumentData,
}))

vi.mock('./i18n.ts', () => ({
  t: vi.fn((key: string) => ({ 'error.notFound': 'does not exist.', 'error.back': 'Back' }[key] || key)),
}))

describe('renderDocumentRoute', () => {
  let app: HTMLElement
  let fixNavLinks: ReturnType<typeof vi.fn>

  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>'
    app = document.querySelector<HTMLElement>('#app')!
    fixNavLinks = vi.fn()
    vi.useFakeTimers()
    vi.mocked(getLang).mockReturnValue('en')
    vi.mocked(setLang).mockImplementation(() => {})
    vi.mocked(getPublicDocument).mockReturnValue(undefined)
    vi.mocked(getPublicDocuments).mockReturnValue([])
    vi.mocked(fetchPublicDocument).mockResolvedValue(null)
    vi.mocked(publicDocumentToIDocumentData).mockImplementation((doc, lang) => createDocumentData(doc.slug, lang))
    vi.mocked(initDocumentPage).mockClear()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('uses section-aware local lookup before fetching document routes', async () => {
    const blogDoc = createDoc('weekly', 'blog')
    vi.mocked(getPublicDocuments).mockReturnValue([blogDoc])

    await renderDocumentRoute({
      app,
      fixNavLinks: fixNavLinks as () => void,
      route: { kind: 'document', section: 'blog', slug: 'weekly' },
    })

    expect(fetchPublicDocument).not.toHaveBeenCalled()
    expect(publicDocumentToIDocumentData).toHaveBeenCalledWith(blogDoc, 'en')
    expect(initDocumentPage).toHaveBeenCalledWith(expect.objectContaining({
      seo: { canonicalPath: 'https://docs.menggekkd.me/weekly' },
    }), { section: 'blog' })

    vi.runOnlyPendingTimers()
    expect(fixNavLinks).toHaveBeenCalledOnce()
  })

  it('falls back to fetching by slug and renders not found state', async () => {
    const fetchedDoc = createDoc('remote', 'docs')
    vi.mocked(fetchPublicDocument).mockResolvedValueOnce(fetchedDoc)

    await renderDocumentRoute({
      app,
      fixNavLinks: fixNavLinks as () => void,
      route: { kind: 'document', section: '', slug: 'remote' },
    })

    expect(fetchPublicDocument).toHaveBeenCalledWith('remote')
    expect(initDocumentPage).toHaveBeenCalledWith(expect.any(Object), { section: 'docs' })

    vi.mocked(fetchPublicDocument).mockResolvedValueOnce(null)
    await renderDocumentRoute({
      app,
      fixNavLinks: fixNavLinks as () => void,
      route: { kind: 'document', section: '', slug: 'missing' },
    })

    expect(app.querySelector('.docs-state')?.textContent).toContain('"missing" does not exist.')
  })

  it('preserves document language-change rerender behavior', async () => {
    const doc = createDoc('intro', 'docs')
    vi.mocked(getPublicDocument).mockReturnValue(doc)

    await renderDocumentRoute({
      app,
      fixNavLinks: fixNavLinks as () => void,
      route: { kind: 'document', section: '', slug: 'intro' },
    })

    window.dispatchEvent(new CustomEvent('language-changed', { detail: { lang: 'zh' } }))

    expect(setLang).toHaveBeenCalledWith('zh')
    expect(publicDocumentToIDocumentData).toHaveBeenLastCalledWith(doc, 'zh')
    expect(initDocumentPage).toHaveBeenLastCalledWith(expect.objectContaining({
      meta: { title: 'intro-zh' },
    }), { section: 'docs' })
  })
})

function createDoc(slug: string, section: string): PublicDocument {
  return {
    slug,
    section,
    visibility: 'public',
    folders: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    rawContent: { en: '', zh: '' },
    seo: {
      enabled: false,
      title: { en: slug, zh: slug },
      description: { en: '', zh: '' },
    },
    meta: {
      title: slug,
      summary: `${slug} summary`,
    },
  } as PublicDocument
}

function createDocumentData(slug: string, lang: 'en' | 'zh'): IDocumentData {
  return {
    meta: { title: `${slug}-${lang}` },
    content: '',
    rawContent: '',
    seo: {},
  }
}

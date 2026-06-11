// @vitest-environment jsdom

import { act, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountReactRoot } from '../shared/react/mountReactRoot.tsx'

const pageEntryMocks = vi.hoisted(() => ({
  currentLang: 'en' as 'en' | 'zh',
  documentPageIsland: vi.fn(),
  fetchPublicDocument: vi.fn(),
  footer: vi.fn(),
  getPublicDocument: vi.fn(),
  header: vi.fn(),
  initPublicContent: vi.fn(),
  interceptor: vi.fn(),
  mountedNode: null as ReactNode | null,
  mountPublicPage: vi.fn((node: ReactNode) => {
    pageEntryMocks.mountedNode = node
    return () => {}
  }),
  publicDocumentToIDocumentData: vi.fn(),
  renderDocumentPageContent: vi.fn(() => {
    throw new Error('document page entries should render DocumentPageIsland directly')
  }),
}))

vi.mock('../site/components/DocumentPage.ts', () => ({
  renderDocumentPageContent: pageEntryMocks.renderDocumentPageContent,
}))

vi.mock('../site/components/DocumentPageIsland.tsx', async () => {
  const { createElement } = await vi.importActual<typeof import('react')>('react')

  pageEntryMocks.documentPageIsland.mockImplementation((props: { data: { meta: { title: string | { en?: string; zh?: string } } } }) => {
    const title = props.data.meta.title
    const localizedTitle = typeof title === 'string'
      ? title
      : title[pageEntryMocks.currentLang] ?? title.en ?? title.zh ?? ''

    return createElement('article', {
      'data-document-island': 'true',
      'data-title': localizedTitle,
    })
  })

  return {
    DocumentPageIsland: pageEntryMocks.documentPageIsland,
  }
})

vi.mock('../site/components/Header.ts', () => ({
  mountHeader: pageEntryMocks.header,
}))

vi.mock('../site/components/Footer.ts', () => ({
  mountFooter: pageEntryMocks.footer,
}))

vi.mock('../site/runtime/mountPublicPage.tsx', () => ({
  mountPublicPage: pageEntryMocks.mountPublicPage,
}))

vi.mock('../site/runtime/useLang.ts', () => ({
  useLang: vi.fn(() => pageEntryMocks.currentLang),
}))

vi.mock('../utils/interceptor.ts', () => ({
  setupExternalLinkInterceptor: pageEntryMocks.interceptor,
}))

vi.mock('../shared/content/publicContent.ts', () => ({
  fetchPublicDocument: pageEntryMocks.fetchPublicDocument,
  getPublicDocument: pageEntryMocks.getPublicDocument,
  initPublicContent: pageEntryMocks.initPublicContent,
  publicDocumentToIDocumentData: pageEntryMocks.publicDocumentToIDocumentData,
}))

describe('document page entries', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>'
    window.history.replaceState(null, '', '/document.html')
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

    pageEntryMocks.currentLang = 'en'
    pageEntryMocks.mountedNode = null
    pageEntryMocks.documentPageIsland.mockClear()
    pageEntryMocks.fetchPublicDocument.mockReset()
    pageEntryMocks.footer.mockClear()
    pageEntryMocks.getPublicDocument.mockReset()
    pageEntryMocks.header.mockClear()
    pageEntryMocks.initPublicContent.mockReset()
    pageEntryMocks.initPublicContent.mockResolvedValue(undefined)
    pageEntryMocks.interceptor.mockClear()
    pageEntryMocks.mountPublicPage.mockClear()
    pageEntryMocks.publicDocumentToIDocumentData.mockReset()
    pageEntryMocks.renderDocumentPageContent.mockClear()
    vi.resetModules()
  })

  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('privacy policy renders the document island directly', async () => {
    await import('./privacy-policy.tsx')

    expect(pageEntryMocks.header).toHaveBeenCalledOnce()
    expect(pageEntryMocks.footer).toHaveBeenCalledOnce()
    expect(pageEntryMocks.mountPublicPage).toHaveBeenCalledOnce()

    await renderMountedPage()

    expect(document.querySelector('[data-document-island]')?.getAttribute('data-title')).toBe('Privacy Policy')
    expect(pageEntryMocks.documentPageIsland).toHaveBeenCalled()
    expect(pageEntryMocks.renderDocumentPageContent).not.toHaveBeenCalled()
  })

  it('document template renders the document island directly', async () => {
    await import('./document.tsx')

    await vi.waitFor(() => expect(pageEntryMocks.mountPublicPage).toHaveBeenCalledOnce())

    await renderMountedPage()

    expect(document.querySelector('[data-document-island]')?.getAttribute('data-title')).toBe('Document Engine Guide')
    expect(pageEntryMocks.documentPageIsland).toHaveBeenCalled()
    expect(pageEntryMocks.renderDocumentPageContent).not.toHaveBeenCalled()
  })
})

async function renderMountedPage(): Promise<void> {
  if (!pageEntryMocks.mountedNode) {
    throw new Error('Expected page entry to mount a React node.')
  }

  await act(async () => {
    mountReactRoot(document.getElementById('app')!, pageEntryMocks.mountedNode)
  })
}

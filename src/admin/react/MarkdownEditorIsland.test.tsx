// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MarkdownEditorIsland } from './MarkdownEditorIsland.tsx'

const apiMocks = vi.hoisted(() => ({
  deleteContent: vi.fn(async () => undefined),
  deleteLocalContent: vi.fn(),
  getLocalContent: vi.fn(() => [{
    id: 'local-content',
    slug: 'local-only',
    title: 'Local Only',
    body: 'Local body',
    updatedAt: '2026-06-10T00:00:00.000Z',
    category: 'page',
  }]),
  listContent: vi.fn(async () => [{
    id: 'remote-content',
    slug: 'cloudflare-page',
    title: 'Cloudflare Page',
    body: 'Remote body',
    updatedAt: '2026-06-11T00:00:00.000Z',
    category: 'page',
  }]),
  saveContent: vi.fn(async record => ({
    id: record.id || 'saved-content',
    slug: record.slug,
    title: record.title || record.slug,
    body: record.body || '',
    updatedAt: '2026-06-11T00:00:00.000Z',
    category: record.category || 'page',
  })),
  saveLocalContent: vi.fn(),
}))

vi.mock('../utils/api.ts', () => ({
  deleteContent: apiMocks.deleteContent,
  deleteLocalContent: apiMocks.deleteLocalContent,
  getLocalContent: apiMocks.getLocalContent,
  listContent: apiMocks.listContent,
  saveContent: apiMocks.saveContent,
  saveLocalContent: apiMocks.saveLocalContent,
}))

vi.mock('../components/Toast.ts', () => ({
  showToast: vi.fn(),
}))

async function waitFor(predicate: () => boolean): Promise<void> {
  for (let i = 0; i < 30; i += 1) {
    if (predicate()) return
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0))
    })
  }
  expect(predicate()).toBe(true)
}

describe('MarkdownEditorIsland', () => {
  let rootElement: HTMLDivElement
  let root: Root

  beforeEach(() => {
    ;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    document.body.innerHTML = '<div id="root"></div>'
    rootElement = document.querySelector<HTMLDivElement>('#root')!
    root = createRoot(rootElement)
    apiMocks.listContent.mockClear()
    apiMocks.getLocalContent.mockClear()
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('loads editable content from the API instead of localStorage', async () => {
    await act(async () => {
      root.render(<MarkdownEditorIsland />)
    })

    await waitFor(() => rootElement.textContent?.includes('Cloudflare Page') ?? false)

    expect(apiMocks.listContent).toHaveBeenCalledTimes(1)
    expect(rootElement.textContent).toContain('Cloudflare Page')
    expect(rootElement.textContent).not.toContain('Local Only')
  })

  it('renders the preview with the sanitized document markdown engine', async () => {
    await act(async () => {
      root.render(<MarkdownEditorIsland />)
    })

    await waitFor(() => rootElement.textContent?.includes('Cloudflare Page') ?? false)

    const textarea = rootElement.querySelector<HTMLTextAreaElement>('#md-editor')!
    await act(async () => {
      textarea.value = '<img src=x onerror="window.__previewInjected = true">\n\n```ts\nconsole.log("safe")\n```'
      textarea.dispatchEvent(new Event('input', { bubbles: true }))
    })

    const preview = rootElement.querySelector<HTMLElement>('#md-preview')!
    expect(preview.innerHTML).not.toContain('onerror')
    expect(preview.querySelector('.doc-code-block')).toBeTruthy()
    expect(preview.querySelector('.doc-code-copy')).toBeTruthy()
    expect(preview.textContent).toContain('console.log("safe")')
  })
})

// @vitest-environment jsdom

import type { ContentRecord } from '../utils/api.ts'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderMarkdownEditor } from './MarkdownEditor.ts'

const apiMocks = vi.hoisted(() => {
  const state = {
    content: [] as ContentRecord[],
  }

  return {
    state,
    getLocalContent: vi.fn(() => state.content),
    saveLocalContent: vi.fn((record: ContentRecord) => {
      const index = state.content.findIndex(item => item.slug === record.slug)
      if (index >= 0) state.content[index] = record
      else state.content.push(record)
    }),
    deleteLocalContent: vi.fn((slug: string) => {
      state.content = state.content.filter(item => item.slug !== slug)
    }),
  }
})

const toastMocks = vi.hoisted(() => ({
  showToast: vi.fn(),
}))

vi.mock('../utils/api.ts', () => ({
  getLocalContent: apiMocks.getLocalContent,
  saveLocalContent: apiMocks.saveLocalContent,
  deleteLocalContent: apiMocks.deleteLocalContent,
}))

vi.mock('./Toast.ts', () => ({
  showToast: toastMocks.showToast,
}))

function click(element: Element | null): void {
  expect(element).toBeInstanceOf(HTMLElement)
  ;(element as HTMLElement).click()
}

function setInput(selector: string, value: string): void {
  const input = document.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(selector)
  expect(input).toBeInstanceOf(HTMLElement)
  input!.value = value
  input!.dispatchEvent(new Event('input', { bubbles: true }))
  input!.dispatchEvent(new Event('change', { bubbles: true }))
}

async function waitFor(predicate: () => boolean): Promise<void> {
  for (let i = 0; i < 20; i += 1) {
    if (predicate()) return
    await new Promise(resolve => setTimeout(resolve, 0))
  }

  expect(predicate()).toBe(true)
}

describe('renderMarkdownEditor React island compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    apiMocks.state.content = []
    apiMocks.getLocalContent.mockClear()
    apiMocks.saveLocalContent.mockClear()
    apiMocks.deleteLocalContent.mockClear()
    toastMocks.showToast.mockClear()
    vi.stubGlobal('crypto', {
      randomUUID: () => 'content-test-id',
    })
  })

  it('mounts a markdown editor island through the existing renderer contract', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderMarkdownEditor(container)
    await waitFor(() => container.querySelector('[data-react-island="markdown-editor"]') !== null)

    expect(container.textContent).toContain('Markdown Editor')
    expect(container.querySelector('#md-editor')).toBeInstanceOf(HTMLTextAreaElement)
    expect(container.querySelector('#md-preview')).toBeInstanceOf(HTMLElement)
  })

  it('saves a new markdown document with live preview content', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderMarkdownEditor(container)
    await waitFor(() => container.querySelector('#md-save-btn') !== null)
    click(container.querySelector('#md-new-btn'))
    setInput('#md-slug', 'hello-world')
    setInput('#md-title', 'Hello World')
    setInput('#md-editor', '# Hello\n\n**World**')
    await waitFor(() => (container.querySelector('#md-preview')?.innerHTML ?? '').includes('<h1>Hello</h1>'))
    click(container.querySelector('#md-save-btn'))
    await waitFor(() => apiMocks.saveLocalContent.mock.calls.length > 0)

    expect(apiMocks.saveLocalContent).toHaveBeenCalledWith(expect.objectContaining({
      id: 'content-test-id',
      slug: 'hello-world',
      title: 'Hello World',
      body: '# Hello\n\n**World**',
      category: 'page',
    }))
    expect(toastMocks.showToast).toHaveBeenCalledWith('Saved "Hello World"', 'success')
  })
})

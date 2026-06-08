// @vitest-environment jsdom

import type { AdminDocument, DocFolder } from '../data/bridge.ts'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderDocumentManager } from './DocumentManager.ts'

const bridgeMocks = vi.hoisted(() => {
  const state = {
    documents: [] as AdminDocument[],
    folders: [] as DocFolder[],
  }

  return {
    state,
    getAdminDocuments: vi.fn(() => state.documents),
    saveAdminDocument: vi.fn(async (document: AdminDocument) => {
      const index = state.documents.findIndex(item => item.slug === document.slug)
      if (index >= 0) state.documents[index] = document
      else state.documents.push(document)
    }),
    deleteAdminDocument: vi.fn(async (slug: string) => {
      state.documents = state.documents.filter(document => document.slug !== slug)
    }),
    fetchDocFolders: vi.fn(async () => state.folders),
    saveDocFolders: vi.fn(async (_section: string, folders: DocFolder[]) => {
      state.folders = [...folders]
      return true
    }),
    renameDocFolder: vi.fn(async () => true),
    deleteDocFolder: vi.fn(async () => true),
  }
})

const toastMocks = vi.hoisted(() => ({
  showToast: vi.fn(),
}))

vi.mock('../data/bridge.ts', () => ({
  getAdminDocuments: bridgeMocks.getAdminDocuments,
  saveAdminDocument: bridgeMocks.saveAdminDocument,
  deleteAdminDocument: bridgeMocks.deleteAdminDocument,
  fetchDocFolders: bridgeMocks.fetchDocFolders,
  saveDocFolders: bridgeMocks.saveDocFolders,
  renameDocFolder: bridgeMocks.renameDocFolder,
  deleteDocFolder: bridgeMocks.deleteDocFolder,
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
  for (let i = 0; i < 30; i += 1) {
    if (predicate()) return
    await new Promise(resolve => setTimeout(resolve, 0))
  }

  expect(predicate()).toBe(true)
}

describe('renderDocumentManager React island compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    bridgeMocks.state.documents = []
    bridgeMocks.state.folders = []
    bridgeMocks.getAdminDocuments.mockClear()
    bridgeMocks.saveAdminDocument.mockClear()
    bridgeMocks.deleteAdminDocument.mockClear()
    bridgeMocks.fetchDocFolders.mockClear()
    bridgeMocks.saveDocFolders.mockClear()
    bridgeMocks.renameDocFolder.mockClear()
    bridgeMocks.deleteDocFolder.mockClear()
    toastMocks.showToast.mockClear()
    vi.stubGlobal('crypto', {
      randomUUID: () => 'folder-test-id',
    })
  })

  it('mounts a document manager island through the existing renderer contract', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderDocumentManager(container)
    await waitFor(() => container.querySelector('[data-react-island="document-manager"]') !== null)

    expect(container.textContent).toContain('Sections')
    expect(container.textContent).toContain('Docs')
    expect(container.textContent).toContain('No documents')
  })

  it('saves a new document from the editor modal', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderDocumentManager(container)
    await waitFor(() => container.querySelector('#dm-new-btn') !== null)
    click(container.querySelector('#dm-new-btn'))
    await waitFor(() => document.querySelector('#doc-save') !== null)
    setInput('#doc-slug', 'hello-doc')
    setInput('#doc-tEn', 'Hello Doc')
    setInput('#doc-sEn', 'Short summary')
    setInput('#doc-md-en', '# Hello\n\nBody')
    setInput('#doc-visibility', 'public')
    setInput('#doc-section', 'docs')
    click(document.querySelector('#doc-save'))
    await waitFor(() => bridgeMocks.saveAdminDocument.mock.calls.length > 0)

    expect(bridgeMocks.saveAdminDocument).toHaveBeenCalledWith(expect.objectContaining({
      slug: 'hello-doc',
      section: 'docs',
      visibility: 'public',
      folders: [],
      meta: expect.objectContaining({
        title: { en: 'Hello Doc', zh: 'hello-doc' },
        summary: { en: 'Short summary', zh: '' },
      }),
      rawContent: {
        en: '# Hello\n\nBody',
        zh: '',
      },
    }))
    expect(toastMocks.showToast).toHaveBeenCalledWith('Document "hello-doc" saved!', 'success')
  })
})

// @vitest-environment jsdom

import type { IWorkProcess } from '../../data/work-process.ts'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWorkProcessManager } from './WorkProcessManager.ts'

const bridgeMocks = vi.hoisted(() => {
  const state = {
    processes: [] as IWorkProcess[],
  }

  return {
    state,
    getAdminWorkProcesses: vi.fn(() => state.processes),
    saveAdminWorkProcesses: vi.fn(async (data: IWorkProcess[]) => {
      state.processes = [...data]
    }),
    downloadAsJSON: vi.fn(),
  }
})

const toastMocks = vi.hoisted(() => ({
  showToast: vi.fn(),
}))

vi.mock('../data/bridge.ts', () => ({
  getAdminWorkProcesses: bridgeMocks.getAdminWorkProcesses,
  saveAdminWorkProcesses: bridgeMocks.saveAdminWorkProcesses,
  downloadAsJSON: bridgeMocks.downloadAsJSON,
}))

vi.mock('./Toast.ts', () => ({
  showToast: toastMocks.showToast,
}))

vi.mock('../../data/i18n.ts', () => ({
  getLang: () => 'en',
  getLocalized: (text: string | Record<string, string>, lang = 'en') => (
    typeof text === 'string' ? text : text[lang] ?? text.en ?? ''
  ),
}))

function click(element: Element | null): void {
  expect(element).toBeInstanceOf(HTMLElement)
  ;(element as HTMLElement).click()
}

function setInput(selector: string, value: string): void {
  const input = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)
  expect(input).toBeInstanceOf(HTMLElement)
  input!.value = value
  input!.dispatchEvent(new Event('input', { bubbles: true }))
}

function setInputAt(selector: string, index: number, value: string): void {
  const input = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(selector).item(index)
  expect(input).toBeInstanceOf(HTMLElement)
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

async function waitFor(predicate: () => boolean): Promise<void> {
  for (let i = 0; i < 20; i += 1) {
    if (predicate()) return
    await new Promise(resolve => setTimeout(resolve, 0))
  }

  expect(predicate()).toBe(true)
}

describe('renderWorkProcessManager React island compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    bridgeMocks.state.processes = []
    bridgeMocks.getAdminWorkProcesses.mockClear()
    bridgeMocks.saveAdminWorkProcesses.mockClear()
    bridgeMocks.downloadAsJSON.mockClear()
    toastMocks.showToast.mockClear()
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0)
      return 0
    })
  })

  it('mounts a work process manager island through the existing renderer contract', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderWorkProcessManager(container)
    await waitFor(() => container.querySelector('[data-react-island="work-process-manager"]') !== null)

    expect(container.textContent).toContain('Work Process')
    expect(container.querySelector('.admin-table')).toBeInstanceOf(HTMLTableElement)
    expect(container.querySelectorAll('tbody tr').length).toBeGreaterThan(0)
  })

  it('renders the modal preview through the React work-process island', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderWorkProcessManager(container)
    await waitFor(() => container.querySelector('#wp-new-btn') !== null)

    click(container.querySelector('#wp-new-btn'))
    await waitFor(() => document.querySelector('#wp-preview') !== null)
    expect(document.querySelector('#wp-preview')?.textContent).toContain('Add layers to preview')

    click(document.querySelector('#wp-add-layer'))
    await waitFor(() => document.querySelector('.wp-l-url') !== null)
    setInput('.wp-l-url', '/artworks/test.webp')
    setInput('.wp-l-en', 'Sketch')
    setInput('.wp-l-zh', '草图')
    setInput('.wp-l-z', '4')
    await waitFor(() => document.querySelector('#wp-preview .embed-work-process') !== null)

    expect(document.querySelector('#wp-preview .ewp-label')?.textContent).toBe('Sketch')
    expect(document.querySelector<HTMLImageElement>('#wp-preview .ewp-layer img')?.src).toContain('/artworks/test.webp')
  })

  it('does not reset the preview slider when unrelated modal fields change', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderWorkProcessManager(container)
    await waitFor(() => container.querySelector('#wp-new-btn') !== null)

    click(container.querySelector('#wp-new-btn'))
    await waitFor(() => document.querySelector('#wp-preview') !== null)
    click(document.querySelector('#wp-add-layer'))
    click(document.querySelector('#wp-add-layer'))
    await waitFor(() => document.querySelectorAll('.wp-l-url').length === 2)
    setInputAt('.wp-l-url', 0, '/artworks/wireframe.webp')
    setInputAt('.wp-l-en', 0, 'Wireframe')
    setInputAt('.wp-l-z', 0, '1')
    setInputAt('.wp-l-url', 1, '/artworks/rendered.webp')
    setInputAt('.wp-l-en', 1, 'Rendered')
    setInputAt('.wp-l-z', 1, '2')
    await waitFor(() => document.querySelectorAll('#wp-preview .ewp-layer').length === 2)
    expect(document.querySelector('#wp-preview .ewp-label')?.textContent).toBe('Rendered')

    document.querySelector<HTMLElement>('#wp-preview .ewp-track')?.dispatchEvent(new KeyboardEvent('keydown', {
      bubbles: true,
      key: 'ArrowLeft',
    }))
    await waitFor(() => document.querySelector('#wp-preview .ewp-label')?.textContent === 'Wireframe')

    setInput('#wp-tEn', 'Updated process title')
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(document.querySelector('#wp-preview .ewp-label')?.textContent).toBe('Wireframe')
  })

  it('saves a new process with layer data from the modal', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderWorkProcessManager(container)
    await waitFor(() => container.querySelector('#wp-new-btn') !== null)

    click(container.querySelector('#wp-new-btn'))
    await waitFor(() => document.querySelector('#wp-save') !== null)
    setInput('#wp-id', 'wp-test-process')
    setInput('#wp-tEn', 'Process title')
    setInput('#wp-dEn', 'Process description')
    setInput('#wp-cat', '3d')
    setInput('#wp-date', '2026-06-08')
    click(document.querySelector('#wp-add-layer'))
    await waitFor(() => document.querySelector('.wp-l-url') !== null)
    setInput('.wp-l-url', '/artworks/test.webp')
    setInput('.wp-l-en', 'Sketch')
    setInput('.wp-l-zh', '草图')
    setInput('.wp-l-z', '4')
    click(document.querySelector('#wp-save'))
    await waitFor(() => bridgeMocks.saveAdminWorkProcesses.mock.calls.length > 0)

    const saved = bridgeMocks.saveAdminWorkProcesses.mock.calls.at(-1)?.[0][0]
    expect(saved).toMatchObject({
      id: 'wp-test-process',
      title: { en: 'Process title', zh: '' },
      description: { en: 'Process description', zh: '' },
      date: '2026-06-08',
      category: '3d',
      layers: [{
        imageUrl: '/artworks/test.webp',
        label: { en: 'Sketch', zh: '草图' },
        zIndex: 4,
      }],
    })
  })
})

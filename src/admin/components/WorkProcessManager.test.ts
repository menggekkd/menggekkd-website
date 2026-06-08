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

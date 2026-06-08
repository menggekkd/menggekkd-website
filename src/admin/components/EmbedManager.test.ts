// @vitest-environment jsdom

import type { EmbedItem } from '../../data/embeds.ts'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderEmbedManager } from './EmbedManager.ts'

const bridgeMocks = vi.hoisted(() => {
  const state = {
    embeds: [] as EmbedItem[],
  }

  return {
    state,
    getAdminEmbeds: vi.fn(() => state.embeds),
    saveAdminEmbeds: vi.fn(async (data: EmbedItem[]) => {
      state.embeds = [...data]
    }),
    downloadAsJSON: vi.fn(),
  }
})

const toastMocks = vi.hoisted(() => ({
  showToast: vi.fn(),
}))

vi.mock('../data/bridge.ts', () => ({
  getAdminEmbeds: bridgeMocks.getAdminEmbeds,
  saveAdminEmbeds: bridgeMocks.saveAdminEmbeds,
  downloadAsJSON: bridgeMocks.downloadAsJSON,
}))

vi.mock('./Toast.ts', () => ({
  showToast: toastMocks.showToast,
}))

vi.mock('../../data/i18n.ts', () => ({
  getLang: () => 'en',
}))

function click(element: Element | null): void {
  expect(element).toBeInstanceOf(HTMLElement)
  ;(element as HTMLElement).click()
}

function setInput(selector: string, value: string): void {
  const input = document.querySelector<HTMLInputElement>(selector)
  expect(input).toBeInstanceOf(HTMLInputElement)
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

describe('renderEmbedManager React island compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    bridgeMocks.state.embeds = []
    bridgeMocks.getAdminEmbeds.mockClear()
    bridgeMocks.saveAdminEmbeds.mockClear()
    bridgeMocks.downloadAsJSON.mockClear()
    toastMocks.showToast.mockClear()
  })

  it('mounts an embed manager island through the existing renderer contract', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderEmbedManager(container)
    await waitFor(() => container.querySelector('[data-react-island="embed-manager"]') !== null)

    expect(container.textContent).toContain('Embedded Media')
    expect(container.querySelector('.admin-table')).toBeInstanceOf(HTMLTableElement)
    expect(container.querySelectorAll('tbody tr').length).toBeGreaterThan(0)
  })

  it('keeps unsafe iframe URLs out of saved embed data', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderEmbedManager(container)
    await waitFor(() => container.querySelector('#em-new-btn') !== null)

    click(container.querySelector('#em-new-btn'))
    await waitFor(() => document.querySelector('#em-save') !== null)
    setInput('#em-tEn', 'Unsafe video')
    setInput('#em-id', 'unsafe-video')
    setInput('#em-iframe', 'javascript:alert(1)')
    click(document.querySelector('#em-save'))
    await waitFor(() => toastMocks.showToast.mock.calls.length > 0)

    expect(bridgeMocks.saveAdminEmbeds).not.toHaveBeenCalled()
    expect(toastMocks.showToast).toHaveBeenCalledWith('Unsupported iframe URL', 'error')
  })
})

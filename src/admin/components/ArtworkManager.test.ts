// @vitest-environment jsdom

import type { Artwork } from '../../data/artworks.ts'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderArtworkManager } from './ArtworkManager.ts'

const bridgeMocks = vi.hoisted(() => {
  const state = {
    artworks: [] as Artwork[],
  }

  return {
    state,
    getAdminArtworks: vi.fn(() => state.artworks),
    saveAdminArtworks: vi.fn(async (data: Artwork[]) => {
      state.artworks = [...data]
    }),
    downloadAsJSON: vi.fn(),
  }
})

const toastMocks = vi.hoisted(() => ({
  showToast: vi.fn(),
}))

const apiMocks = vi.hoisted(() => ({
  getLocalImages: vi.fn(() => []),
  getLocalFolders: vi.fn(() => []),
}))

const lightboxMocks = vi.hoisted(() => ({
  openLightbox: vi.fn(),
}))

vi.mock('../data/bridge.ts', () => ({
  getAdminArtworks: bridgeMocks.getAdminArtworks,
  saveAdminArtworks: bridgeMocks.saveAdminArtworks,
  downloadAsJSON: bridgeMocks.downloadAsJSON,
}))

vi.mock('./Toast.ts', () => ({
  showToast: toastMocks.showToast,
}))

vi.mock('../utils/api.ts', () => ({
  getLocalImages: apiMocks.getLocalImages,
  getLocalFolders: apiMocks.getLocalFolders,
}))

vi.mock('../../components/Lightbox.ts', () => ({
  openLightbox: lightboxMocks.openLightbox,
}))

vi.mock('../../data/i18n.ts', () => ({
  getLang: () => 'en',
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

describe('renderArtworkManager React island compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    bridgeMocks.state.artworks = []
    bridgeMocks.getAdminArtworks.mockClear()
    bridgeMocks.saveAdminArtworks.mockClear()
    bridgeMocks.downloadAsJSON.mockClear()
    toastMocks.showToast.mockClear()
    apiMocks.getLocalImages.mockClear()
    apiMocks.getLocalFolders.mockClear()
    lightboxMocks.openLightbox.mockClear()
  })

  it('mounts an artwork manager island through the existing renderer contract', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderArtworkManager(container)
    await waitFor(() => container.querySelector('[data-react-island="artwork-manager"]') !== null)

    expect(container.textContent).toContain('Artwork Gallery')
    expect(container.querySelector('.admin-table')).toBeInstanceOf(HTMLTableElement)
    expect(container.querySelectorAll('tbody tr').length).toBeGreaterThan(0)
  })

  it('saves a new artwork with localized fields and external URLs', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderArtworkManager(container)
    await waitFor(() => container.querySelector('#aw-new-btn') !== null)

    click(container.querySelector('#aw-new-btn'))
    await waitFor(() => document.querySelector('#aw-modal-save') !== null)
    setInput('#aw-id', 'aw-test-artwork')
    setInput('#aw-url', '/artworks/test.webp')
    setInput('#aw-thumb', '/artworks/test-thumb.webp')
    setInput('#aw-tEn', 'Artwork title')
    setInput('#aw-dEn', 'Artwork description')
    setInput('#aw-date', '2026-06-08')
    setInput('#aw-cat', 'illustrations')
    setInput('#aw-ratio', '1.25')
    setInput('.aw-ext-input', 'https://example.com/artwork')
    click(document.querySelector('#aw-feat-wrap'))
    click(document.querySelector('#aw-modal-save'))
    await waitFor(() => bridgeMocks.saveAdminArtworks.mock.calls.length > 0)

    const saved = bridgeMocks.saveAdminArtworks.mock.calls.at(-1)?.[0][0]
    expect(saved).toMatchObject({
      id: 'aw-test-artwork',
      url: '/artworks/test.webp',
      thumbnail: '/artworks/test-thumb.webp',
      title: { en: 'Artwork title', zh: '' },
      description: { en: 'Artwork description', zh: '' },
      date: '2026-06-08',
      category: 'illustrations',
      aspectRatio: 1.25,
      featured: true,
      externalUrl: 'https://example.com/artwork',
    })
  })
})

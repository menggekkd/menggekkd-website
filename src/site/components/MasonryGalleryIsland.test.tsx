// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Artwork } from '../../data/artworks.ts'
import { MasonryGalleryIsland } from './MasonryGalleryIsland.tsx'

const lightboxMocks = vi.hoisted(() => ({
  openLightbox: vi.fn(),
}))

vi.mock('../../data/i18n.ts', () => ({
  getLocalized: vi.fn((value: string | { en?: string; zh?: string }) => {
    if (typeof value === 'string') return value
    return value.en ?? value.zh ?? ''
  }),
}))

vi.mock('./Lightbox.ts', () => ({
  openLightbox: lightboxMocks.openLightbox,
}))

describe('MasonryGalleryIsland', () => {
  let host: HTMLElement
  let root: Root

  beforeEach(() => {
    document.body.innerHTML = '<div id="gallery-host"></div>'
    host = document.querySelector<HTMLElement>('#gallery-host')!
    root = createRoot(host)
    lightboxMocks.openLightbox.mockClear()
    setInnerWidth(1024)
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })
  })

  it('removes the resize listener when unmounted', async () => {
    const addSpy = vi.spyOn(window, 'addEventListener')
    const removeSpy = vi.spyOn(window, 'removeEventListener')

    await act(async () => {
      root.render(<MasonryGalleryIsland artworks={[createArtwork()]} />)
    })

    expect(host.querySelector('.masonry-section')).not.toBeNull()
    expect(addSpy).toHaveBeenCalledWith('resize', expect.any(Function))

    await act(async () => {
      root.unmount()
    })

    const resizeHandler = addSpy.mock.calls.find(call => call[0] === 'resize')?.[1]
    expect(removeSpy).toHaveBeenCalledWith('resize', resizeHandler)
    expect(host.querySelector('.masonry-section')).toBeNull()
  })

  it('renders an empty gallery structure without items', async () => {
    await act(async () => {
      root.render(<MasonryGalleryIsland artworks={[]} title="Gallery" />)
    })

    expect(host.querySelector('.masonry-section-title')?.textContent).toBe('Gallery')
    expect(host.querySelectorAll('.masonry-item')).toHaveLength(0)
  })

  it('renders title, columns, image metadata, and opens the lightbox', async () => {
    const artworks = [
      createArtwork({ id: 'artwork-1', aspectRatio: 1 }),
      createArtwork({ id: 'artwork-2', aspectRatio: 2, title: 'Wide' }),
      createArtwork({ id: 'artwork-3', aspectRatio: 0.5, title: 'Tall' }),
    ]

    await act(async () => {
      root.render(<MasonryGalleryIsland artworks={artworks} title="Featured" />)
    })

    expect(host.querySelector('.masonry-section-title')?.textContent).toBe('Featured')
    expect(host.querySelector('.masonry-grid')?.getAttribute('role')).toBe('list')
    expect(host.querySelectorAll('.masonry-col')).toHaveLength(3)
    expect(host.querySelectorAll('.masonry-item')).toHaveLength(3)
    expect(host.querySelector<HTMLImageElement>('.masonry-img')?.src).toBe('http://localhost:3000/artwork-thumb.webp')
    expect(host.querySelector<HTMLImageElement>('.masonry-img')?.alt).toBe('Artwork')
    expect(host.querySelector<HTMLElement>('.masonry-item-inner')?.style.aspectRatio).toBe('1 / 1')

    await act(async () => {
      host.querySelector<HTMLElement>('.masonry-item')?.click()
    })

    expect(lightboxMocks.openLightbox).toHaveBeenCalledWith('artwork-1', artworks)
  })

  it('opens the lightbox from keyboard activation', async () => {
    await act(async () => {
      root.render(<MasonryGalleryIsland artworks={[createArtwork()]} />)
    })
    await act(async () => {
      host.querySelector<HTMLElement>('.masonry-item')?.dispatchEvent(new KeyboardEvent('keydown', {
        bubbles: true,
        key: 'Enter',
      }))
    })

    expect(lightboxMocks.openLightbox).toHaveBeenCalledOnce()
  })

  it('marks images as loaded when they load', async () => {
    await act(async () => {
      root.render(<MasonryGalleryIsland artworks={[createArtwork()]} />)
    })
    const img = host.querySelector<HTMLImageElement>('.masonry-img')
    const inner = host.querySelector<HTMLElement>('.masonry-item-inner')

    expect(img?.classList.contains('is-loaded')).toBe(false)
    expect(inner?.classList.contains('is-loaded')).toBe(false)

    await act(async () => {
      img?.dispatchEvent(new Event('load'))
    })

    expect(img?.classList.contains('is-loaded')).toBe(true)
    expect(inner?.classList.contains('is-loaded')).toBe(true)
  })

  it('switches between desktop and mobile column counts on resize', async () => {
    await act(async () => {
      root.render(<MasonryGalleryIsland artworks={[
        createArtwork({ id: 'artwork-1' }),
        createArtwork({ id: 'artwork-2' }),
      ]} />)
    })

    expect(host.querySelectorAll('.masonry-col')).toHaveLength(3)

    setInnerWidth(768)
    await act(async () => {
      window.dispatchEvent(new Event('resize'))
    })

    expect(host.querySelectorAll('.masonry-col')).toHaveLength(2)
  })
})

function setInnerWidth(width: number): void {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    value: width,
  })
}

function createArtwork(overrides: Partial<Artwork> = {}): Artwork {
  return {
    id: 'artwork-1',
    url: '/artwork.webp',
    thumbnail: '/artwork-thumb.webp',
    title: {
      en: 'Artwork',
      zh: '作品',
    },
    description: {
      en: '',
      zh: '',
    },
    date: '2026-01-01',
    category: 'illustrations',
    aspectRatio: 1,
    featured: false,
    ...overrides,
  }
}

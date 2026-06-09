// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Artwork } from '../data/artworks.ts'
import { mountMasonryGallery } from './MasonryGallery.ts'

vi.mock('../data/i18n.ts', () => ({
  getLocalized: vi.fn((value: string | { en?: string; zh?: string }) => {
    if (typeof value === 'string') return value
    return value.en ?? value.zh ?? ''
  }),
}))

vi.mock('./Lightbox.ts', () => ({
  openLightbox: vi.fn(),
}))

describe('mountMasonryGallery', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="gallery-host"></div>'
  })

  it('returns cleanup that removes the resize listener and mounted section', () => {
    const addSpy = vi.spyOn(window, 'addEventListener')
    const removeSpy = vi.spyOn(window, 'removeEventListener')
    const host = document.querySelector<HTMLElement>('#gallery-host')!

    const cleanup = mountMasonryGallery(host, [createArtwork()])

    expect(host.querySelector('.masonry-section')).not.toBeNull()
    expect(addSpy).toHaveBeenCalledWith('resize', expect.any(Function))

    cleanup()

    const resizeHandler = addSpy.mock.calls.find(call => call[0] === 'resize')?.[1]
    expect(removeSpy).toHaveBeenCalledWith('resize', resizeHandler)
    expect(host.querySelector('.masonry-section')).toBeNull()
  })
})

function createArtwork(): Artwork {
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
  }
}

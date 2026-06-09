// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Artwork } from '../data/artworks.ts'
import { mountCarousel } from './Carousel.ts'

vi.mock('../data/i18n.ts', () => ({
  getLocalized: vi.fn((value: string | { en?: string; zh?: string }) => {
    if (typeof value === 'string') return value
    return value.en ?? value.zh ?? ''
  }),
}))

vi.mock('./Lightbox.ts', () => ({
  openLightbox: vi.fn(),
}))

describe('mountCarousel', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="carousel-host"></div>'
  })

  it('returns cleanup that clears autoplay and removes the mounted section', () => {
    vi.useFakeTimers()
    const clearIntervalSpy = vi.spyOn(window, 'clearInterval')
    const host = document.querySelector<HTMLElement>('#carousel-host')!

    const cleanup = mountCarousel(host, createArtworks(), createArtworks(), {
      autoplay: true,
      autoplayInterval: 1000,
    })

    expect(host.querySelector('.carousel-section')).not.toBeNull()

    cleanup()

    expect(clearIntervalSpy).toHaveBeenCalledOnce()
    expect(host.querySelector('.carousel-section')).toBeNull()
    vi.useRealTimers()
  })
})

function createArtworks(): Artwork[] {
  return [
    createArtwork('artwork-1'),
    createArtwork('artwork-2'),
  ]
}

function createArtwork(id: string): Artwork {
  return {
    id,
    url: `/${id}.webp`,
    thumbnail: `/${id}-thumb.webp`,
    title: {
      en: id,
      zh: id,
    },
    description: {
      en: '',
      zh: '',
    },
    date: '2026-01-01',
    category: 'illustrations',
    aspectRatio: 1,
    featured: true,
  }
}

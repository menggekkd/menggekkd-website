// @vitest-environment jsdom

import { act } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Artwork } from '../data/artworks.ts'
import { mountCarousel } from './Carousel.ts'

const carouselMocks = vi.hoisted(() => ({
  openLightbox: vi.fn(),
}))

vi.mock('../data/i18n.ts', () => ({
  getLocalized: vi.fn((value: string | { en?: string; zh?: string }) => {
    if (typeof value === 'string') return value
    return value.en ?? value.zh ?? ''
  }),
}))

vi.mock('./Lightbox.ts', () => ({
  openLightbox: carouselMocks.openLightbox,
}))

describe('mountCarousel', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="carousel-host"></div>'
    carouselMocks.openLightbox.mockClear()
  })

  it('returns cleanup that clears autoplay and removes the mounted section', async () => {
    vi.useFakeTimers()
    const clearIntervalSpy = vi.spyOn(window, 'clearInterval')
    const host = document.querySelector<HTMLElement>('#carousel-host')!
    let cleanup = () => {}

    await act(async () => {
      cleanup = mountCarousel(host, createArtworks(), createArtworks(), {
        autoplay: true,
        autoplayInterval: 1000,
      })
    })

    expect(host.querySelector('.carousel-section')).not.toBeNull()

    await act(async () => {
      cleanup()
    })

    expect(clearIntervalSpy).toHaveBeenCalledOnce()
    expect(host.querySelector('.carousel-section')).toBeNull()
    vi.useRealTimers()
  })

  it('does not mount when there are no featured artworks', async () => {
    const host = document.querySelector<HTMLElement>('#carousel-host')!
    let cleanup = () => {}

    await act(async () => {
      cleanup = mountCarousel(host, [createArtwork('artwork-1', { featured: false })], createArtworks())
    })

    expect(host.querySelector('.carousel-section')).toBeNull()

    cleanup()
  })

  it('renders featured slides, metadata, and opens the lightbox', async () => {
    const host = document.querySelector<HTMLElement>('#carousel-host')!
    const artworks = [
      createArtwork('artwork-1'),
      createArtwork('artwork-2', { featured: false }),
      createArtwork('artwork-3'),
    ]

    await act(async () => {
      mountCarousel(host, artworks, artworks, { title: 'Featured' })
    })

    expect(host.querySelector('.carousel-section-title')?.textContent).toBe('Featured')
    expect(host.querySelectorAll('.carousel-slide')).toHaveLength(2)
    expect(host.querySelectorAll('.carousel-dot')).toHaveLength(2)
    expect(host.querySelector('.carousel-dot')?.classList.contains('is-active')).toBe(true)
    expect(host.querySelector<HTMLImageElement>('.carousel-slide-img')?.src).toBe('http://localhost:3000/artwork-1.webp')
    expect(host.querySelector<HTMLImageElement>('.carousel-slide-img')?.alt).toBe('artwork-1')
    expect(host.querySelector('.carousel-slide-caption-title')?.textContent).toBe('artwork-1')

    await act(async () => {
      host.querySelector<HTMLElement>('.carousel-slide')?.click()
    })

    expect(carouselMocks.openLightbox).toHaveBeenCalledWith('artwork-1', artworks)
  })

  it('navigates with buttons and dots', async () => {
    const host = document.querySelector<HTMLElement>('#carousel-host')!

    await act(async () => {
      mountCarousel(host, createArtworks(), createArtworks())
    })

    await act(async () => {
      host.querySelector<HTMLButtonElement>('.carousel-next')?.click()
    })
    expect(host.querySelector<HTMLElement>('.carousel-track')?.style.transform).toBe('translateX(-100%)')
    expect(host.querySelectorAll('.carousel-dot')[1]?.classList.contains('is-active')).toBe(true)

    await act(async () => {
      host.querySelector<HTMLButtonElement>('.carousel-prev')?.click()
    })
    expect(host.querySelector<HTMLElement>('.carousel-track')?.style.transform).toBe('translateX(-0%)')
    expect(host.querySelectorAll('.carousel-dot')[0]?.classList.contains('is-active')).toBe(true)

    await act(async () => {
      host.querySelectorAll<HTMLButtonElement>('.carousel-dot')[1]?.click()
    })
    expect(host.querySelector<HTMLElement>('.carousel-track')?.style.transform).toBe('translateX(-100%)')
  })

  it('navigates with touch swipes', async () => {
    const host = document.querySelector<HTMLElement>('#carousel-host')!

    await act(async () => {
      mountCarousel(host, createArtworks(), createArtworks())
    })
    const viewport = host.querySelector<HTMLElement>('.carousel-viewport')!

    await act(async () => {
      dispatchTouchEvent(viewport, 'touchstart', 100)
      dispatchTouchEvent(viewport, 'touchend', 20)
    })

    expect(host.querySelector<HTMLElement>('.carousel-track')?.style.transform).toBe('translateX(-100%)')
  })

  it('advances with autoplay', async () => {
    vi.useFakeTimers()
    const host = document.querySelector<HTMLElement>('#carousel-host')!

    await act(async () => {
      mountCarousel(host, createArtworks(), createArtworks(), {
        autoplay: true,
        autoplayInterval: 1000,
      })
    })

    await act(async () => {
      vi.advanceTimersByTime(1000)
    })

    expect(host.querySelector<HTMLElement>('.carousel-track')?.style.transform).toBe('translateX(-100%)')
    vi.useRealTimers()
  })
})

function createArtworks(): Artwork[] {
  return [
    createArtwork('artwork-1'),
    createArtwork('artwork-2'),
  ]
}

function dispatchTouchEvent(element: HTMLElement, type: string, clientX: number): void {
  element.dispatchEvent(new TouchEvent(type, {
    bubbles: true,
    changedTouches: [{ clientX } as Touch],
    touches: [{ clientX } as Touch],
  }))
}

function createArtwork(id: string, overrides: Partial<Artwork> = {}): Artwork {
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
    ...overrides,
  }
}

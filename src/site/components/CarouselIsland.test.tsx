// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Artwork } from '../../data/artworks.ts'
import { CarouselIsland } from './CarouselIsland.tsx'

const carouselMocks = vi.hoisted(() => ({
  openLightbox: vi.fn(),
}))

vi.mock('../../data/i18n.ts', () => ({
  getLocalized: vi.fn((value: string | { en?: string; zh?: string }) => {
    if (typeof value === 'string') return value
    return value.en ?? value.zh ?? ''
  }),
}))

vi.mock('./Lightbox.ts', () => ({
  openLightbox: carouselMocks.openLightbox,
}))

describe('CarouselIsland', () => {
  let host: HTMLElement
  let root: Root

  beforeEach(() => {
    document.body.innerHTML = '<div id="carousel-host"></div>'
    host = document.querySelector<HTMLElement>('#carousel-host')!
    root = createRoot(host)
    carouselMocks.openLightbox.mockClear()
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })
  })

  it('clears autoplay when unmounted', async () => {
    vi.useFakeTimers()
    const clearIntervalSpy = vi.spyOn(window, 'clearInterval')

    await act(async () => {
      root.render(<CarouselIsland allArtworks={createArtworks()} artworks={createArtworks()} autoplay autoplayInterval={1000} />)
    })

    expect(host.querySelector('.carousel-section')).not.toBeNull()

    await act(async () => {
      root.unmount()
    })

    expect(clearIntervalSpy).toHaveBeenCalledOnce()
    expect(host.querySelector('.carousel-section')).toBeNull()
    vi.useRealTimers()
  })

  it('does not render when there are no featured artworks', async () => {
    await act(async () => {
      root.render(<CarouselIsland
        allArtworks={createArtworks()}
        artworks={[createArtwork('artwork-1', { featured: false })]}
      />)
    })

    expect(host.querySelector('.carousel-section')).toBeNull()
  })

  it('renders featured slides, metadata, and opens the lightbox', async () => {
    const artworks = [
      createArtwork('artwork-1'),
      createArtwork('artwork-2', { featured: false }),
      createArtwork('artwork-3'),
    ]

    await act(async () => {
      root.render(<CarouselIsland allArtworks={artworks} artworks={artworks} title="Featured" />)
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
    await act(async () => {
      root.render(<CarouselIsland allArtworks={createArtworks()} artworks={createArtworks()} />)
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
    await act(async () => {
      root.render(<CarouselIsland allArtworks={createArtworks()} artworks={createArtworks()} />)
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

    await act(async () => {
      root.render(<CarouselIsland
        allArtworks={createArtworks()}
        artworks={createArtworks()}
        autoplay
        autoplayInterval={1000}
      />)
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

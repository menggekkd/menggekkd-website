// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Artwork } from '../../data/artworks.ts'
import { __resetLightboxForTests, closeLightbox, openLightbox } from './Lightbox.ts'

const i18nMocks = vi.hoisted(() => ({
  currentLang: 'en' as 'en' | 'zh',
  getLang: vi.fn(() => i18nMocks.currentLang),
  getLocalized: vi.fn((value: string | { en?: string; zh?: string }) => {
    if (typeof value === 'string') return value
    return value[i18nMocks.currentLang] ?? value.en ?? value.zh ?? ''
  }),
}))

vi.mock('../../data/i18n.ts', () => ({
  getLang: i18nMocks.getLang,
  getLocalized: i18nMocks.getLocalized,
}))

describe('Lightbox', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    document.body.removeAttribute('style')
    document.documentElement.removeAttribute('style')
    i18nMocks.currentLang = 'en'
    i18nMocks.getLang.mockClear()
    i18nMocks.getLocalized.mockClear()
    mockScrollPosition(120)
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  })

  afterEach(() => {
    __resetLightboxForTests()
    vi.restoreAllMocks()
  })

  it('opens at the requested artwork and renders metadata', () => {
    const artworks = createArtworks()

    openLightbox('artwork-2', artworks)

    const overlay = getOverlay()
    expect(overlay.classList.contains('is-open')).toBe(true)
    expect(document.querySelector<HTMLImageElement>('.lightbox-img')?.alt).toBe('Second')
    expect(document.querySelector('.lightbox-title')?.textContent).toBe('Second')
    expect(document.querySelector('.lightbox-desc')?.textContent).toBe('Second description')
    expect(document.querySelector('.lightbox-counter')?.textContent).toBe('2 / 3')
    expect(document.body.style.position).toBe('fixed')
    expect(document.body.style.top).toBe('-120px')
  })

  it('closes from the public API and restores the pre-open scroll position', () => {
    openLightbox('artwork-1', createArtworks())

    closeLightbox()

    expect(getOverlay().classList.contains('is-open')).toBe(false)
    expect(document.body.style.position).toBe('')
    expect(document.body.style.overflow).toBe('')
    expect(document.documentElement.style.scrollBehavior).toBe('')
    expect(window.scrollTo).toHaveBeenCalledWith(0, 120)
  })

  it('navigates with buttons and wraps at list boundaries', () => {
    openLightbox('artwork-1', createArtworks())

    document.querySelector<HTMLButtonElement>('.lightbox-next')?.click()
    expect(document.querySelector('.lightbox-title')?.textContent).toBe('Second')
    expect(document.querySelector('.lightbox-counter')?.textContent).toBe('2 / 3')

    document.querySelector<HTMLButtonElement>('.lightbox-prev')?.click()
    expect(document.querySelector('.lightbox-title')?.textContent).toBe('First')
    expect(document.querySelector('.lightbox-counter')?.textContent).toBe('1 / 3')

    document.querySelector<HTMLButtonElement>('.lightbox-prev')?.click()
    expect(document.querySelector('.lightbox-title')?.textContent).toBe('Third')
    expect(document.querySelector('.lightbox-counter')?.textContent).toBe('3 / 3')
  })

  it('updates visible copy when the active language changes', () => {
    openLightbox('artwork-1', createArtworks())

    i18nMocks.currentLang = 'zh'
    window.dispatchEvent(new CustomEvent('language-changed', { detail: { lang: 'zh' } }))

    expect(document.querySelector<HTMLImageElement>('.lightbox-img')?.alt).toBe('第一')
    expect(document.querySelector('.lightbox-title')?.textContent).toBe('第一')
    expect(document.querySelector('.lightbox-desc')?.textContent).toBe('第一描述')
    expect(document.querySelector('.lightbox-hint-nav')?.textContent).toBe('切换图片')
    expect(document.querySelector('.lightbox-hint-close')?.textContent).toBe('关闭灯箱')
    expect(document.querySelector('.lightbox-hint-zoom')?.textContent).toBe('缩放图片')
  })

  it('restores the original scroll position after repeated open calls before close', () => {
    openLightbox('artwork-1', createArtworks())
    mockScrollPosition(0)

    openLightbox('artwork-2', createArtworks())
    closeLightbox()

    expect(window.scrollTo).toHaveBeenCalledWith(0, 120)
  })

  it('does not leave duplicate global listeners across repeated lifecycle resets', () => {
    const addSpy = vi.spyOn(window, 'addEventListener')
    const removeSpy = vi.spyOn(window, 'removeEventListener')
    const documentAddSpy = vi.spyOn(document, 'addEventListener')
    const documentRemoveSpy = vi.spyOn(document, 'removeEventListener')

    openLightbox('artwork-1', createArtworks())
    __resetLightboxForTests()
    openLightbox('artwork-1', createArtworks())
    __resetLightboxForTests()

    const addedLanguageHandlers = addSpy.mock.calls.filter(([type]) => type === 'language-changed')
    const removedLanguageHandlers = removeSpy.mock.calls.filter(([type]) => type === 'language-changed')

    expect(addedLanguageHandlers).toHaveLength(2)
    expect(removedLanguageHandlers).toHaveLength(2)
    expect(removedLanguageHandlers.map(([, handler]) => handler)).toEqual(addedLanguageHandlers.map(([, handler]) => handler))

    const addedKeydownHandlers = documentAddSpy.mock.calls.filter(([type]) => type === 'keydown')
    const removedKeydownHandlers = documentRemoveSpy.mock.calls.filter(([type]) => type === 'keydown')

    expect(addedKeydownHandlers).toHaveLength(2)
    expect(removedKeydownHandlers).toHaveLength(2)
    expect(removedKeydownHandlers.map(([, handler]) => handler)).toEqual(addedKeydownHandlers.map(([, handler]) => handler))
    expect(document.querySelectorAll('.lightbox-overlay')).toHaveLength(0)
  })
})

function getOverlay(): HTMLElement {
  return document.querySelector<HTMLElement>('.lightbox-overlay')!
}

function mockScrollPosition(value: number): void {
  Object.defineProperty(window, 'scrollY', {
    configurable: true,
    value,
  })
}

function createArtworks(): Artwork[] {
  return [
    createArtwork('artwork-1', 'First', '第一', 'First description', '第一描述'),
    createArtwork('artwork-2', 'Second', '第二', 'Second description', '第二描述'),
    createArtwork('artwork-3', 'Third', '第三', 'Third description', '第三描述'),
  ]
}

function createArtwork(id: string, enTitle: string, zhTitle: string, enDescription: string, zhDescription: string): Artwork {
  return {
    id,
    url: `/${id}.webp`,
    thumbnail: `/${id}-thumb.webp`,
    title: {
      en: enTitle,
      zh: zhTitle,
    },
    description: {
      en: enDescription,
      zh: zhDescription,
    },
    date: '2026-01-01',
    category: 'illustrations',
    aspectRatio: 1,
    featured: false,
  }
}

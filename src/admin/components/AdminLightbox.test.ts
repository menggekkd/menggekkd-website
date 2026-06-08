// @vitest-environment jsdom

import type { ImageRecord } from '../utils/api.ts'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { openAdminLightbox } from './AdminLightbox.ts'

vi.mock('../../data/i18n.ts', () => ({
  getLocalized: (value: string | { en?: string; zh?: string } | undefined) => {
    if (!value) return ''
    return typeof value === 'string' ? value : value.en || value.zh || ''
  },
}))

function makeImage(overrides: Partial<ImageRecord>): ImageRecord {
  return {
    id: overrides.id || 'image-1',
    filename: overrides.filename || 'image.webp',
    url: overrides.url || '/uploads/image.webp',
    webpUrl: overrides.webpUrl,
    size: overrides.size ?? 1024,
    webpSize: overrides.webpSize,
    width: overrides.width ?? 100,
    height: overrides.height ?? 50,
    aspectRatio: overrides.aspectRatio ?? 2,
    uploadedAt: overrides.uploadedAt || '2026-01-01T00:00:00.000Z',
    folders: overrides.folders || [],
    tags: overrides.tags || [],
    alt: overrides.alt,
    description: overrides.description,
  }
}

function click(element: Element | null): void {
  expect(element).toBeInstanceOf(HTMLElement)
  ;(element as HTMLElement).click()
}

describe('openAdminLightbox React island compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn(async () => undefined),
      },
    })
  })

  it('opens an admin lightbox island and navigates images', () => {
    openAdminLightbox([
      makeImage({ id: 'first', filename: 'first.webp', url: '/first.webp', alt: { en: 'First image', zh: '' } }),
      makeImage({ id: 'second', filename: 'second.webp', url: '/second.webp', tags: ['tagged'] }),
    ], 'first')

    expect(document.querySelector('[data-react-island="admin-lightbox"]')).toBeInstanceOf(HTMLElement)
    expect(document.querySelector<HTMLImageElement>('.admin-lightbox-img-wrap img')?.src).toContain('/first.webp')
    expect(document.querySelector('.admin-lightbox-counter')?.textContent).toBe('1 / 2')
    expect(document.body.style.overflow).toBe('hidden')

    click(document.querySelector('.admin-lightbox-next'))

    expect(document.querySelector<HTMLImageElement>('.admin-lightbox-img-wrap img')?.src).toContain('/second.webp')
    expect(document.querySelector('.admin-lightbox-counter')?.textContent).toBe('2 / 2')
    expect(document.body.textContent).toContain('#tagged')
  })

  it('zooms, resets, copies, and closes with Escape', () => {
    openAdminLightbox([makeImage({ id: 'first', filename: 'first.webp', url: '/first.webp' })], 'first')

    click(document.querySelector('#alb-zoomin'))
    expect(document.querySelector<HTMLImageElement>('.admin-lightbox-img-wrap img')?.style.transform).toContain('scale(1.25)')

    click(document.querySelector('#alb-reset'))
    expect(document.querySelector<HTMLImageElement>('.admin-lightbox-img-wrap img')?.style.transform).toContain('scale(1)')

    click(document.querySelector('#alb-copy'))
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('/first.webp')

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(document.querySelector('.admin-lightbox')).toBeNull()
    expect(document.body.style.overflow).toBe('')
  })
})

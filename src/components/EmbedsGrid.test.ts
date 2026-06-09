// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { EmbedItem } from '../data/embeds.ts'
import { mountEmbedsGrid } from './EmbedsGrid.ts'

vi.mock('../data/i18n.ts', () => ({
  getLocalized: vi.fn((value: string | { en?: string; zh?: string }) => {
    if (typeof value === 'string') return value
    return value.en ?? value.zh ?? ''
  }),
}))

vi.mock('../utils/platform.ts', () => ({
  getPlatformIcon: vi.fn(() => 'fa-solid fa-arrow-up-right-from-square'),
}))

describe('mountEmbedsGrid', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="embeds-host"></div>'
  })

  it('returns cleanup that removes the mounted section', () => {
    const host = document.querySelector<HTMLElement>('#embeds-host')!

    const cleanup = mountEmbedsGrid(host, [createEmbed()])

    expect(host.querySelector('.embeds-section')).not.toBeNull()
    expect(host.querySelector('.embed-card')).not.toBeNull()

    cleanup()

    expect(host.querySelector('.embeds-section')).toBeNull()
  })
})

function createEmbed(): EmbedItem {
  return {
    id: 'embed-1',
    type: 'youtube',
    iframeUrl: 'https://www.youtube.com/embed/video-id',
    title: {
      en: 'Video',
      zh: '视频',
    },
    description: {
      en: '',
      zh: '',
    },
    aspectRatio: 16 / 9,
  }
}

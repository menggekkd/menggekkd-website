// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { EmbedItem } from '../../data/embeds.ts'
import { EmbedsGridIsland } from './EmbedsGridIsland.tsx'

vi.mock('../../data/i18n.ts', () => ({
  getLocalized: vi.fn((value: string | { en?: string; zh?: string }) => {
    if (typeof value === 'string') return value
    return value.en ?? value.zh ?? ''
  }),
}))

vi.mock('../../utils/platform.ts', () => ({
  getPlatformIcon: vi.fn(() => 'fa-solid fa-arrow-up-right-from-square'),
}))

describe('EmbedsGridIsland', () => {
  let host: HTMLElement
  let root: Root

  beforeEach(() => {
    document.body.innerHTML = '<div id="embeds-host"></div>'
    host = document.querySelector<HTMLElement>('#embeds-host')!
    root = createRoot(host)
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })
  })

  it('removes the mounted section on unmount', async () => {
    await act(async () => {
      root.render(<EmbedsGridIsland embeds={[createEmbed()]} />)
    })

    expect(host.querySelector('.embeds-section')).not.toBeNull()
    expect(host.querySelector('.embed-card')).not.toBeNull()

    await act(async () => {
      root.unmount()
    })

    expect(host.querySelector('.embeds-section')).toBeNull()
  })

  it('renders an empty embeds section without cards', async () => {
    await act(async () => {
      root.render(<EmbedsGridIsland embeds={[]} title="Videos" />)
    })

    expect(host.querySelector('.embeds-section-title')?.textContent).toBe('Videos')
    expect(host.querySelectorAll('.embed-card')).toHaveLength(0)
  })

  it('renders safe embeds with metadata and external links', async () => {
    await act(async () => {
      root.render(<EmbedsGridIsland
        embeds={[
          createEmbed(),
          createEmbed({
            id: 'embed-2',
            type: 'bilibili',
            iframeUrl: '//player.bilibili.com/player.html?bvid=BV123&page=1',
            title: 'Bilibili',
            description: 'External video',
          }),
        ]}
        title="Videos"
      />)
    })

    expect(host.querySelector('.embeds-section-title')?.textContent).toBe('Videos')
    expect(host.querySelectorAll('.embed-card')).toHaveLength(2)
    expect(host.querySelector('.embed-card')?.getAttribute('data-embed-type')).toBe('youtube')
    expect(host.querySelector<HTMLIFrameElement>('.embed-iframe')?.src).toBe('https://www.youtube.com/embed/video-id')
    expect(host.querySelector<HTMLIFrameElement>('.embed-iframe')?.title).toBe('Video')
    expect(host.querySelector('.embed-card-title')?.textContent).toBe('Video')
    expect(host.querySelector('.embed-open-link')?.getAttribute('href')).toBe('https://www.youtube.com/watch?v=video-id')
    expect(host.querySelectorAll('.embed-open-link')[1]?.getAttribute('href')).toBe('https://www.bilibili.com/video/BV123')
  })

  it('skips unsafe iframe urls', async () => {
    await act(async () => {
      root.render(<EmbedsGridIsland embeds={[
        createEmbed({ iframeUrl: 'javascript:alert(1)' }),
        createEmbed({ id: 'embed-2' }),
      ]} />)
    })

    expect(host.querySelectorAll('.embed-card')).toHaveLength(1)
  })

  it('marks the frame wrapper as loaded when the iframe loads', async () => {
    await act(async () => {
      root.render(<EmbedsGridIsland embeds={[createEmbed()]} />)
    })
    const iframe = host.querySelector<HTMLIFrameElement>('.embed-iframe')
    const frameWrap = host.querySelector<HTMLElement>('.embed-frame-wrap')

    expect(frameWrap?.classList.contains('is-loaded')).toBe(false)

    await act(async () => {
      iframe?.dispatchEvent(new Event('load'))
    })

    expect(frameWrap?.classList.contains('is-loaded')).toBe(true)
  })
})

function createEmbed(overrides: Partial<EmbedItem> = {}): EmbedItem {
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
    ...overrides,
  }
}

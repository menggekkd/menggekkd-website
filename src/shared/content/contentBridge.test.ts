// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Artwork } from '../../data/artworks.ts'

const artwork: Artwork = {
  id: 'admin-artwork',
  url: '/artworks/admin.webp',
  thumbnail: '/artworks/admin-thumb.webp',
  title: { en: 'Admin Artwork', zh: '后台作品' },
  description: { en: 'Loaded from API', zh: '来自 API' },
  date: '2026-06-11',
  category: 'illustrations',
  aspectRatio: 1,
  featured: true,
}

function jsonResponse(data: unknown): Response {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

async function loadBridge() {
  vi.resetModules()
  return import('./contentBridge.ts')
}

describe('contentBridge resilient public reads', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: vi.fn((key: string) => store.get(key) ?? null),
      setItem: vi.fn((key: string, value: string) => {
        store.set(key, value)
      }),
      removeItem: vi.fn((key: string) => {
        store.delete(key)
      }),
      clear: vi.fn(() => {
        store.clear()
      }),
    })
  })

  afterEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('hydrates the in-memory cache from localStorage before attempting API refresh', async () => {
    localStorage.setItem('admin_data_artworks', JSON.stringify([artwork]))
    localStorage.setItem('admin_data_embeds', JSON.stringify([]))
    localStorage.setItem('admin_data_workProcesses', JSON.stringify([]))
    localStorage.setItem('admin_data_documents', JSON.stringify([]))
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new Error('network down')
    }))

    const bridge = await loadBridge()
    await bridge.initDataBridge()

    expect(bridge.getAdminArtworks()).toEqual([artwork])
  })

  it('keeps fulfilled endpoint data when a parallel API endpoint fails', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('/api/artworks')) return jsonResponse([artwork])
      if (url.includes('/api/embeds')) throw new Error('embeds down')
      return jsonResponse([])
    })
    vi.stubGlobal('fetch', fetchMock)

    const bridge = await loadBridge()
    await bridge.initDataBridge()

    expect(bridge.getAdminArtworks()).toEqual([artwork])
    expect(bridge.getAdminEmbeds()).toEqual([])
  })

  it('passes AbortSignal to content reads so slow public endpoints can time out', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => jsonResponse([]))
    vi.stubGlobal('fetch', fetchMock)

    const bridge = await loadBridge()
    await bridge.initDataBridge()

    expect(fetchMock).toHaveBeenCalled()
    for (const [, init] of fetchMock.mock.calls) {
      expect((init as RequestInit | undefined)?.signal).toBeInstanceOf(AbortSignal)
    }
  })

  it('does not update memory or localStorage when a write fails', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ error: 'down' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    }))
    vi.stubGlobal('fetch', fetchMock)

    const bridge = await loadBridge()

    await expect(bridge.saveAdminArtworks([artwork])).rejects.toThrow('API 503')
    expect(bridge.getAdminArtworks()).toEqual([])
    expect(localStorage.getItem('admin_data_artworks')).toBeNull()
  })
})

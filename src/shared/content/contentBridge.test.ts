// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Artwork } from '../../data/artworks.ts'
import type { EmbedItem } from '../../data/embeds.ts'
import type { IWorkProcess } from '../../data/work-process.ts'
import type { AdminDocument } from '../contracts/index.ts'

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

const documentRecord: AdminDocument = {
  slug: 'handoff',
  meta: { title: 'Handoff' },
  rawContent: { en: 'English body', zh: '中文內容' },
  section: 'docs',
  visibility: 'public',
  folders: ['root-guides'],
  seo: {
    enabled: true,
    title: { en: 'Handoff', zh: '交接' },
    description: { en: 'Handoff note', zh: '交接說明' },
  },
  createdAt: '2026-06-10T00:00:00.000Z',
  updatedAt: '2026-06-10T00:00:00.000Z',
}

const embed: EmbedItem = {
  id: 'built-in-embed',
  type: 'youtube',
  iframeUrl: 'https://www.youtube.com/embed/aQeS11u-OvQ',
  title: { en: 'Built-in Embed', zh: '內建嵌入' },
  aspectRatio: 16 / 9,
}

const workProcess: IWorkProcess = {
  id: 'built-in-process',
  title: { en: 'Built-in Process', zh: '內建過程' },
  description: { en: 'Process', zh: '過程' },
  date: '2026-06-11',
  category: '3d',
  layers: [],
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

  it('saves a single document through the document-specific API path', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => jsonResponse({ ok: true, count: 1 }))
    vi.stubGlobal('fetch', fetchMock)

    const bridge = await loadBridge()

    await bridge.saveAdminDocument(documentRecord)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/api/documents/handoff')
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: 'PUT' })
    expect(bridge.getAdminDocuments()).toEqual([documentRecord])
  })

  it('deletes a single document through the document-specific API path', async () => {
    localStorage.setItem('admin_data_documents', JSON.stringify([documentRecord]))
    const fetchMock = vi.fn<typeof fetch>(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.includes('/api/artworks') || url.includes('/api/embeds') || url.includes('/api/work-processes')) {
        return jsonResponse([])
      }
      if (url.includes('/api/documents?')) return jsonResponse([documentRecord])
      return jsonResponse({ ok: true, count: 1 })
    })
    vi.stubGlobal('fetch', fetchMock)

    const bridge = await loadBridge()
    await bridge.initDataBridge()
    await bridge.deleteAdminDocument('handoff')

    const writeCall = fetchMock.mock.calls.find(call => String(call[0]).includes('/api/documents/handoff'))
    expect(writeCall?.[1]).toMatchObject({ method: 'DELETE' })
    expect(bridge.getAdminDocuments()).toEqual([])
  })

  it('uses hidden admin artwork entries as tombstones when merging built-in artwork', async () => {
    localStorage.setItem('admin_data_artworks', JSON.stringify([{ ...artwork, hidden: true }]))
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new Error('network down')
    }))

    const bridge = await loadBridge()
    await bridge.initDataBridge()

    expect(bridge.getMergedArtworks([artwork])).toEqual([])
  })

  it('uses hidden admin embed entries as tombstones when merging built-in embeds', async () => {
    localStorage.setItem('admin_data_embeds', JSON.stringify([{ ...embed, hidden: true }]))
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new Error('network down')
    }))

    const bridge = await loadBridge()
    await bridge.initDataBridge()

    expect(bridge.getMergedEmbeds([embed])).toEqual([])
  })

  it('uses hidden admin work process entries as tombstones when merging built-in processes', async () => {
    localStorage.setItem('admin_data_workProcesses', JSON.stringify([{ ...workProcess, hidden: true }]))
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new Error('network down')
    }))

    const bridge = await loadBridge()
    await bridge.initDataBridge()

    expect(bridge.getMergedWorkProcesses([workProcess])).toEqual([])
  })
})

// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AssetManagerIsland } from './AssetManagerIsland.tsx'

const apiMocks = vi.hoisted(() => ({
  deleteAsset: vi.fn(async () => undefined),
  deleteLocalAsset: vi.fn(),
  getLocalAssets: vi.fn(() => [{
    id: 'local-asset',
    name: 'local-only',
    type: 'image',
    url: '/local.webp',
    meta: {},
    updatedAt: '2026-06-10T00:00:00.000Z',
  }]),
  listAssets: vi.fn(async () => [{
    id: 'remote-asset',
    name: 'cloudflare-asset',
    type: 'image',
    url: '/remote.webp',
    meta: {},
    updatedAt: '2026-06-11T00:00:00.000Z',
  }]),
  saveAsset: vi.fn(async record => ({
    id: record.id || 'saved-asset',
    name: record.name,
    type: record.type || 'image',
    url: record.url || '',
    meta: record.meta || {},
    updatedAt: '2026-06-11T00:00:00.000Z',
  })),
  saveLocalAsset: vi.fn(),
}))

vi.mock('../utils/api.ts', () => ({
  deleteAsset: apiMocks.deleteAsset,
  deleteLocalAsset: apiMocks.deleteLocalAsset,
  getLocalAssets: apiMocks.getLocalAssets,
  listAssets: apiMocks.listAssets,
  saveAsset: apiMocks.saveAsset,
  saveLocalAsset: apiMocks.saveLocalAsset,
}))

vi.mock('../components/Toast.ts', () => ({
  showToast: vi.fn(),
}))

async function waitFor(predicate: () => boolean): Promise<void> {
  for (let i = 0; i < 30; i += 1) {
    if (predicate()) return
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0))
    })
  }
  expect(predicate()).toBe(true)
}

describe('AssetManagerIsland', () => {
  let rootElement: HTMLDivElement
  let root: Root

  beforeEach(() => {
    ;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    document.body.innerHTML = '<div id="root"></div>'
    rootElement = document.querySelector<HTMLDivElement>('#root')!
    root = createRoot(rootElement)
    apiMocks.listAssets.mockClear()
    apiMocks.getLocalAssets.mockClear()
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('loads assets from the API instead of localStorage', async () => {
    await act(async () => {
      root.render(<AssetManagerIsland />)
    })

    await waitFor(() => rootElement.textContent?.includes('cloudflare-asset') ?? false)

    expect(apiMocks.listAssets).toHaveBeenCalledTimes(1)
    expect(rootElement.textContent).toContain('cloudflare-asset')
    expect(rootElement.textContent).not.toContain('local-only')
  })
})

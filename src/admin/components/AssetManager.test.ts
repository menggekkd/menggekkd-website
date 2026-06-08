// @vitest-environment jsdom

import type { AssetRecord } from '../utils/api.ts'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderAssetManager } from './AssetManager.ts'

const apiMocks = vi.hoisted(() => {
  const state = {
    assets: [] as AssetRecord[],
  }

  return {
    state,
    getLocalAssets: vi.fn(() => state.assets),
    saveLocalAsset: vi.fn((asset: AssetRecord) => {
      const index = state.assets.findIndex(item => item.name === asset.name)
      if (index >= 0) state.assets[index] = asset
      else state.assets.push(asset)
    }),
    deleteLocalAsset: vi.fn((name: string) => {
      state.assets = state.assets.filter(asset => asset.name !== name)
    }),
  }
})

const toastMocks = vi.hoisted(() => ({
  showToast: vi.fn(),
}))

vi.mock('../utils/api.ts', () => ({
  getLocalAssets: apiMocks.getLocalAssets,
  saveLocalAsset: apiMocks.saveLocalAsset,
  deleteLocalAsset: apiMocks.deleteLocalAsset,
}))

vi.mock('./Toast.ts', () => ({
  showToast: toastMocks.showToast,
}))

function click(element: Element | null): void {
  expect(element).toBeInstanceOf(HTMLElement)
  ;(element as HTMLElement).click()
}

function setInput(selector: string, value: string): void {
  const input = document.querySelector<HTMLInputElement | HTMLSelectElement>(selector)
  expect(input).toBeInstanceOf(HTMLElement)
  input!.value = value
  input!.dispatchEvent(new Event('input', { bubbles: true }))
  input!.dispatchEvent(new Event('change', { bubbles: true }))
}

async function waitFor(predicate: () => boolean): Promise<void> {
  for (let i = 0; i < 20; i += 1) {
    if (predicate()) return
    await new Promise(resolve => setTimeout(resolve, 0))
  }

  expect(predicate()).toBe(true)
}

describe('renderAssetManager React island compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    apiMocks.state.assets = []
    apiMocks.getLocalAssets.mockClear()
    apiMocks.saveLocalAsset.mockClear()
    apiMocks.deleteLocalAsset.mockClear()
    toastMocks.showToast.mockClear()
    vi.stubGlobal('crypto', {
      randomUUID: () => 'asset-test-id',
    })
  })

  it('mounts an asset manager island through the existing renderer contract', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderAssetManager(container)
    await waitFor(() => container.querySelector('[data-react-island="asset-manager"]') !== null)

    expect(container.textContent).toContain('Asset Manager')
    expect(container.textContent).toContain('No assets yet')
  })

  it('saves a new asset from the modal', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderAssetManager(container)
    await waitFor(() => container.querySelector('#ast-new-btn') !== null)

    click(container.querySelector('#ast-new-btn'))
    await waitFor(() => document.querySelector('#ast-save') !== null)
    setInput('#ast-name', 'Hero Background')
    setInput('#ast-type', 'image')
    setInput('#ast-url', 'https://example.com/hero.webp')
    click(document.querySelector('#ast-save'))
    await waitFor(() => apiMocks.saveLocalAsset.mock.calls.length > 0)

    expect(apiMocks.saveLocalAsset).toHaveBeenCalledWith(expect.objectContaining({
      id: 'asset-test-id',
      name: 'Hero Background',
      type: 'image',
      url: 'https://example.com/hero.webp',
      meta: {},
    }))
    expect(toastMocks.showToast).toHaveBeenCalledWith('Saved "Hero Background"', 'success')
    expect(container.textContent).toContain('Hero Background')
  })
})

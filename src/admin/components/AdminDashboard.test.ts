// @vitest-environment jsdom

import type { AdminStats, AssetRecord, ContentRecord, ImageRecord } from '../utils/api.ts'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderDashboard } from './AdminDashboard.ts'

const apiMocks = vi.hoisted(() => {
  const state = {
    stats: {
      imageCount: 2,
      contentCount: 1,
      assetCount: 3,
      totalStorageBytes: 1536,
    } as AdminStats,
    images: [] as ImageRecord[],
    content: [] as ContentRecord[],
    assets: [] as AssetRecord[],
  }

  return {
    state,
    getStats: vi.fn(async () => state.stats),
    getLocalImages: vi.fn(() => state.images),
    getLocalContent: vi.fn(() => state.content),
    getLocalAssets: vi.fn(() => state.assets),
  }
})

const navMocks = vi.hoisted(() => ({
  adminNavigate: vi.fn(),
}))

vi.mock('../utils/api.ts', () => ({
  getStats: apiMocks.getStats,
  getLocalImages: apiMocks.getLocalImages,
  getLocalContent: apiMocks.getLocalContent,
  getLocalAssets: apiMocks.getLocalAssets,
}))

vi.mock('../admin.ts', () => ({
  adminNavigate: navMocks.adminNavigate,
}))

vi.mock('../data/quick-actions.ts', () => ({
  getQuickActions: () => [
    { id: 'images', label: 'Upload Images', icon: 'fa-solid fa-upload', navTarget: 'images', order: 0 },
    { id: 'assets', label: 'Asset Manager', icon: 'fa-solid fa-store', navTarget: 'assets', order: 1, btnClass: 'admin-btn-secondary' },
  ],
}))

function click(element: Element | null): void {
  expect(element).toBeInstanceOf(HTMLElement)
  ;(element as HTMLElement).click()
}

async function waitFor(predicate: () => boolean): Promise<void> {
  for (let i = 0; i < 20; i += 1) {
    if (predicate()) return
    await new Promise(resolve => setTimeout(resolve, 0))
  }

  expect(predicate()).toBe(true)
}

describe('renderDashboard React island compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    apiMocks.state.stats = {
      imageCount: 2,
      contentCount: 1,
      assetCount: 3,
      totalStorageBytes: 1536,
    }
    apiMocks.state.content = [{
      id: 'content-1',
      slug: 'hello-world',
      title: 'Hello World',
      body: '# Hello',
      category: 'page',
      updatedAt: '2026-06-08T00:00:00.000Z',
    }]
    apiMocks.getStats.mockClear()
    apiMocks.getLocalImages.mockClear()
    apiMocks.getLocalContent.mockClear()
    apiMocks.getLocalAssets.mockClear()
    navMocks.adminNavigate.mockClear()
  })

  it('mounts an admin dashboard island with stats and recent content', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderDashboard(container)
    await waitFor(() => container.querySelector('[data-react-island="admin-dashboard"]') !== null)

    expect(container.textContent).toContain('Images')
    expect(container.textContent).toContain('1.5 KB')
    expect(container.textContent).toContain('Recent Content')
    expect(container.textContent).toContain('hello-world')
  })

  it('routes quick actions through the existing admin navigation contract', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderDashboard(container)
    await waitFor(() => container.querySelector('#dash-quick-actions button') !== null)
    click(container.querySelector('#dash-quick-actions button'))

    expect(navMocks.adminNavigate).toHaveBeenCalledWith('images')
  })
})

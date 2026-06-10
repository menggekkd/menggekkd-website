// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminApp } from './AdminApp.tsx'

const apiMocks = vi.hoisted(() => ({
  authenticated: true,
  initDataBridge: vi.fn(async () => undefined),
  initImageStore: vi.fn(async () => undefined),
  isAuthenticated: vi.fn(() => true),
  logout: vi.fn(),
}))

const routeMocks = vi.hoisted(() => ({
  fetchDashboardStats: vi.fn(async () => ({ imageCount: 1, contentCount: 2, assetCount: 3, totalStorageBytes: 4 })),
  fetchDocumentFolders: vi.fn(async () => []),
  imageShouldThrow: false,
  imageRenderCount: 0,
  noopRenderCount: 0,
}))

vi.mock('../data/bridge.ts', () => ({
  initDataBridge: apiMocks.initDataBridge,
}))

vi.mock('../utils/api.ts', () => ({
  initImageStore: apiMocks.initImageStore,
  isAuthenticated: apiMocks.isAuthenticated,
  logout: apiMocks.logout,
  login: vi.fn(async () => undefined),
  isLocalDevAuthAllowed: vi.fn(() => false),
  enableLocalDevAuth: vi.fn(() => false),
  ApiError: class ApiError extends Error {},
}))

vi.mock('../utils/TableResize.ts', () => ({
  makeColumnsResizable: vi.fn(),
}))

vi.mock('./AdminDashboardIsland.tsx', () => ({
  fetchDashboardStats: routeMocks.fetchDashboardStats,
  AdminDashboardIsland: ({ onNavigate }: { onNavigate?: (navId: string) => void }) => (
    <div id="dashboard-page">
      <button id="dashboard-go-images" type="button" onClick={() => onNavigate?.('images')}>Images</button>
    </div>
  ),
}))

vi.mock('./ArtworkManagerIsland.tsx', () => ({
  ArtworkManagerIsland: () => {
    routeMocks.noopRenderCount += 1
    return <div className="route-page">Route Page</div>
  },
}))

vi.mock('./DocumentManagerIsland.tsx', () => ({
  fetchDocumentFolders: routeMocks.fetchDocumentFolders,
  DocumentManagerIsland: () => <div className="route-page">Documents Page</div>,
}))

vi.mock('./EmbedManagerIsland.tsx', () => ({
  EmbedManagerIsland: () => <div className="route-page">Embeds Page</div>,
}))

vi.mock('./ImageManagerIsland.tsx', () => ({
	  ImageManagerIsland: () => {
	    routeMocks.imageRenderCount += 1
	    if (routeMocks.imageShouldThrow) {
	      throw new Error('Failed <img src=x onerror="window.__routeErrorInjected = true">')
	    }
	    return <div id="images-page">Images Page</div>
	  },
}))

vi.mock('./MarkdownEditorIsland.tsx', () => ({
  MarkdownEditorIsland: () => <div className="route-page">Editor Page</div>,
}))

vi.mock('./WorkProcessManagerIsland.tsx', () => ({
  WorkProcessManagerIsland: () => <div className="route-page">Work Process Page</div>,
}))

vi.mock('./AssetManagerIsland.tsx', () => ({
  AssetManagerIsland: () => <div className="route-page">Assets Page</div>,
}))

function click(element: Element | null): void {
  expect(element).toBeInstanceOf(HTMLElement)
  ;(element as HTMLElement).click()
}

async function waitFor(predicate: () => boolean): Promise<void> {
  for (let i = 0; i < 30; i += 1) {
    if (predicate()) return
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0))
    })
  }

  expect(predicate()).toBe(true)
}

describe('AdminApp', () => {
  let rootElement: HTMLDivElement
  let root: Root

  beforeEach(() => {
    ;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    document.body.innerHTML = '<div id="admin-root"></div>'
    rootElement = document.querySelector<HTMLDivElement>('#admin-root')!
    root = createRoot(rootElement)
    apiMocks.authenticated = true
    apiMocks.isAuthenticated.mockImplementation(() => apiMocks.authenticated)
    apiMocks.initDataBridge.mockClear()
    apiMocks.initImageStore.mockClear()
    apiMocks.logout.mockClear()
    routeMocks.fetchDashboardStats.mockClear()
    routeMocks.fetchDocumentFolders.mockClear()
    routeMocks.imageShouldThrow = false
    routeMocks.imageRenderCount = 0
    routeMocks.noopRenderCount = 0
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('initializes stores and renders the default dashboard route for authenticated users', async () => {
    await act(async () => {
      root.render(<AdminApp />)
    })

    await waitFor(() => rootElement.querySelector('#dashboard-page') !== null)

    expect(apiMocks.initDataBridge).toHaveBeenCalledTimes(1)
    expect(apiMocks.initImageStore).toHaveBeenCalledTimes(1)
    expect(rootElement.querySelector('[data-react-island="admin-layout"]')).toBeInstanceOf(HTMLElement)
    expect(rootElement.querySelector('.admin-nav-item.active')?.textContent).toContain('Dashboard')
    expect(rootElement.querySelector('.admin-topbar h2')?.textContent).toBe('Dashboard')
  })

  it('routes nav clicks and dashboard quick actions through React state', async () => {
    await act(async () => {
      root.render(<AdminApp />)
    })

    await waitFor(() => rootElement.querySelector('#dashboard-page') !== null)

    click([...rootElement.querySelectorAll('.admin-nav-item')]
      .find(item => item.textContent?.includes('Image Hosting')) ?? null)

    await waitFor(() => rootElement.querySelector('#images-page') !== null)

    expect(routeMocks.imageRenderCount).toBe(1)
    expect(rootElement.querySelector('.admin-nav-item.active')?.textContent).toContain('Image Hosting')
    expect(rootElement.querySelector('.admin-topbar h2')?.textContent).toBe('Image Hosting')

    click([...rootElement.querySelectorAll('.admin-nav-item')]
      .find(item => item.textContent?.includes('Dashboard')) ?? null)
    await waitFor(() => rootElement.querySelector('#dashboard-page') !== null)

    click(rootElement.querySelector('#dashboard-go-images'))
    await waitFor(() => rootElement.querySelector('#images-page') !== null)

    expect(routeMocks.imageRenderCount).toBe(2)
  })

  it('renders route load errors as text instead of executable markup', async () => {
    routeMocks.imageShouldThrow = true
    vi.spyOn(console, 'error').mockImplementation(() => {})

    await act(async () => {
      root.render(<AdminApp />)
    })

    await waitFor(() => rootElement.querySelector('#dashboard-page') !== null)

    click([...rootElement.querySelectorAll('.admin-nav-item')]
      .find(item => item.textContent?.includes('Image Hosting')) ?? null)

    await waitFor(() => rootElement.querySelector('.admin-empty-state') !== null)

    const errorState = rootElement.querySelector('.admin-empty-state')
    expect(errorState?.textContent).toContain('Failed <img src=x onerror="window.__routeErrorInjected = true">')
    expect(errorState?.querySelector('img')).toBeNull()
    expect((window as typeof window & { __routeErrorInjected?: boolean }).__routeErrorInjected).toBeUndefined()
  })

  it('returns to the login island when auth expires', async () => {
    await act(async () => {
      root.render(<AdminApp />)
    })

    await waitFor(() => rootElement.querySelector('#dashboard-page') !== null)

    apiMocks.authenticated = false
    await act(async () => {
      window.dispatchEvent(new Event('admin-auth-expired'))
    })

    await waitFor(() => rootElement.querySelector('[data-react-island="admin-auth"]') !== null)

    expect(rootElement.querySelector('[data-react-island="admin-layout"]')).toBeNull()
  })
})

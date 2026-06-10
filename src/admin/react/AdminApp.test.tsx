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
  renderDashboard: vi.fn((container: HTMLElement, options?: { onNavigate?: (navId: string) => void }) => {
    container.innerHTML = '<div id="dashboard-page"><button id="dashboard-go-images" type="button">Images</button></div>'
    container.querySelector<HTMLButtonElement>('#dashboard-go-images')?.addEventListener('click', () => {
      options?.onNavigate?.('images')
    })
  }),
  renderImageManager: vi.fn((container: HTMLElement) => {
    container.innerHTML = '<div id="images-page">Images Page</div>'
  }),
  renderNoop: vi.fn((container: HTMLElement) => {
    container.innerHTML = '<div class="route-page">Route Page</div>'
  }),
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

vi.mock('../components/AdminDashboard.ts', () => ({
  renderDashboard: routeMocks.renderDashboard,
}))

vi.mock('../components/ArtworkManager.ts', () => ({
  renderArtworkManager: routeMocks.renderNoop,
}))

vi.mock('../components/DocumentManager.ts', () => ({
  renderDocumentManager: routeMocks.renderNoop,
}))

vi.mock('../components/EmbedManager.ts', () => ({
  renderEmbedManager: routeMocks.renderNoop,
}))

vi.mock('../components/ImageManager.ts', () => ({
  renderImageManager: routeMocks.renderImageManager,
}))

vi.mock('../components/MarkdownEditor.ts', () => ({
  renderMarkdownEditor: routeMocks.renderNoop,
}))

vi.mock('../components/WorkProcessManager.ts', () => ({
  renderWorkProcessManager: routeMocks.renderNoop,
}))

vi.mock('../components/AssetManager.ts', () => ({
  renderAssetManager: routeMocks.renderNoop,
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
    routeMocks.renderDashboard.mockClear()
    routeMocks.renderImageManager.mockClear()
    routeMocks.renderNoop.mockClear()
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

    expect(routeMocks.renderImageManager).toHaveBeenCalledTimes(1)
    expect(rootElement.querySelector('.admin-nav-item.active')?.textContent).toContain('Image Hosting')
    expect(rootElement.querySelector('.admin-topbar h2')?.textContent).toBe('Image Hosting')

    click([...rootElement.querySelectorAll('.admin-nav-item')]
      .find(item => item.textContent?.includes('Dashboard')) ?? null)
    await waitFor(() => rootElement.querySelector('#dashboard-page') !== null)

    click(rootElement.querySelector('#dashboard-go-images'))
    await waitFor(() => rootElement.querySelector('#images-page') !== null)

    expect(routeMocks.renderImageManager).toHaveBeenCalledTimes(2)
  })

  it('renders route load errors as text instead of executable markup', async () => {
    routeMocks.renderImageManager.mockRejectedValueOnce(
      new Error('Failed <img src=x onerror="window.__routeErrorInjected = true">'),
    )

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

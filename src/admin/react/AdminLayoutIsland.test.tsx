// @vitest-environment jsdom

import { act, createRef } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminLayoutIsland, type AdminLayoutIslandHandle } from './AdminLayoutIsland.tsx'
import type { AdminNavSection } from '../data/admin-routes.ts'

const apiMocks = vi.hoisted(() => ({
  logout: vi.fn(),
}))

vi.mock('../utils/api.ts', () => ({
  logout: apiMocks.logout,
}))

function makeSections(onDashboard = vi.fn(), onImages = vi.fn()): AdminNavSection[] {
  return [
    {
      heading: 'Overview',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: 'fa-solid fa-gauge-high', onClick: onDashboard },
        { id: 'images', label: 'Image Hosting', icon: 'fa-solid fa-file-image', onClick: onImages },
      ],
    },
  ]
}

describe('AdminLayoutIsland controlled props', () => {
  let rootElement: HTMLDivElement
  let root: Root

  beforeEach(() => {
    document.body.innerHTML = ''
    rootElement = document.createElement('div')
    document.body.appendChild(rootElement)
    root = createRoot(rootElement)
    apiMocks.logout.mockClear()
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('uses controlled title, active item, and sidebar state when provided', async () => {
    await act(async () => {
      root.render(
        <AdminLayoutIsland
          sections={makeSections()}
          onLogout={vi.fn()}
          title="Controlled Dashboard"
          activeId="images"
          sidebarState="collapsed"
        />,
      )
    })

    expect(rootElement.querySelector('.admin-topbar h2')?.textContent).toBe('Controlled Dashboard')
    expect(rootElement.querySelector('.admin-nav-item.active')?.textContent).toContain('Image Hosting')
    expect(rootElement.querySelector('.admin-sidebar')?.classList.contains('admin-sidebar--collapsed')).toBe(true)
    expect(rootElement.querySelector('.admin-main')?.classList.contains('admin-main--collapsed')).toBe(true)
  })

  it('keeps imperative state as the fallback when controlled props are omitted', async () => {
    const handleRef = createRef<AdminLayoutIslandHandle>()

    await act(async () => {
      root.render(<AdminLayoutIsland ref={handleRef} sections={makeSections()} onLogout={vi.fn()} />)
    })

    await act(async () => {
      handleRef.current?.setTitle('Imperative Dashboard')
      handleRef.current?.setActive('dashboard')
      handleRef.current?.setSidebarState('collapsed')
    })

    expect(rootElement.querySelector('.admin-topbar h2')?.textContent).toBe('Imperative Dashboard')
    expect(rootElement.querySelector('.admin-nav-item.active')?.textContent).toContain('Dashboard')
    expect(rootElement.querySelector('.admin-sidebar')?.classList.contains('admin-sidebar--collapsed')).toBe(true)
  })

  it('notifies controlled shells on navigation while preserving item callbacks', async () => {
    const onImages = vi.fn()
    const onNavigate = vi.fn()

    await act(async () => {
      root.render(
        <AdminLayoutIsland
          sections={makeSections(vi.fn(), onImages)}
          onLogout={vi.fn()}
          onNavigate={onNavigate}
        />,
      )
    })

    await act(async () => {
      ;(rootElement.querySelectorAll('.admin-nav-item')[1] as HTMLButtonElement).click()
    })

    expect(onImages).toHaveBeenCalledTimes(1)
    expect(onNavigate).toHaveBeenCalledWith('images')
    expect(rootElement.querySelector('.admin-nav-item.active')?.textContent).toContain('Image Hosting')
  })
})

// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { AdminLayout, type NavSection } from './AdminLayout.ts'
import { mountReactIsland } from '../react/mountReactIsland.tsx'

const apiMocks = vi.hoisted(() => ({
  logout: vi.fn(),
}))

vi.mock('../utils/api.ts', () => ({
  logout: apiMocks.logout,
}))

function click(element: Element | null): void {
  expect(element).toBeInstanceOf(HTMLElement)
  ;(element as HTMLElement).click()
}

async function waitFor(predicate: () => boolean): Promise<void> {
  for (let i = 0; i < 30; i += 1) {
    if (predicate()) return
    await new Promise(resolve => setTimeout(resolve, 10))
  }

  expect(predicate()).toBe(true)
}

function makeSections(onDashboard = vi.fn(), onImages = vi.fn()): NavSection[] {
  return [
    {
      heading: 'Overview',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: 'fa-solid fa-gauge-high', onClick: onDashboard },
      ],
    },
    {
      heading: 'Tools',
      items: [
        { id: 'images', label: 'Image Hosting', icon: 'fa-solid fa-file-image', onClick: onImages },
      ],
    },
  ]
}

describe('AdminLayout React island compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    apiMocks.logout.mockClear()
  })

  it('mounts the admin shell as a React island while preserving the class API', () => {
    const root = document.createElement('section')
    document.body.appendChild(root)

    const layout = new AdminLayout(root, makeSections(), vi.fn())
    layout.setTitle('Dashboard')
    layout.setActive('dashboard')

    expect(root.querySelector('[data-react-island="admin-layout"]')).toBeInstanceOf(HTMLElement)
    expect(root.textContent).toContain('Admin Panel')
    expect(root.textContent).toContain('Dashboard')
    expect(root.querySelector('.admin-nav-item.active')?.textContent).toContain('Dashboard')
    expect(layout.getContentArea()).toBeInstanceOf(HTMLElement)
    expect(layout.getContentArea().className).toBe('admin-content')
  })

  it('navigates by id and calls the corresponding nav callback', async () => {
    const root = document.createElement('section')
    const onImages = vi.fn()
    document.body.appendChild(root)
    const layout = new AdminLayout(root, makeSections(vi.fn(), onImages), vi.fn())

    layout.navigateTo('images')
    await waitFor(() => root.querySelector('.admin-nav-item.active')?.textContent?.includes('Image Hosting') ?? false)

    expect(onImages).toHaveBeenCalledTimes(1)
    expect(root.querySelector('.admin-nav-item.active')?.textContent).toContain('Image Hosting')
  })

  it('clears mounted page islands before replacing the content area', async () => {
    const root = document.createElement('section')
    document.body.appendChild(root)
    const layout = new AdminLayout(root, makeSections(), vi.fn())
    const content = layout.getContentArea()

    mountReactIsland(content, createElement('div', { id: 'old-page' }, 'Old Page'))
    await waitFor(() => content.querySelector('#old-page') !== null)

    const preparedContent = layout.showLoading()

    expect(preparedContent).toBe(content)
    expect(content.querySelector('#old-page')).toBeNull()
    expect(content.querySelector('.admin-loading-overlay')).toBeInstanceOf(HTMLElement)

    mountReactIsland(content, createElement('div', { id: 'next-page' }, 'Next Page'))
    await waitFor(() => content.querySelector('#next-page') !== null)

    expect(content.textContent).toContain('Next Page')
  })

  it('toggles collapse state and handles logout', async () => {
    const root = document.createElement('section')
    const onLogout = vi.fn()
    document.body.appendChild(root)
    new AdminLayout(root, makeSections(), onLogout)

    click(root.querySelector('.admin-sidebar-collapse'))
    await waitFor(() => root.querySelector('.admin-sidebar')?.classList.contains('admin-sidebar--collapsed') ?? false)
    expect(root.querySelector('.admin-sidebar')?.classList.contains('admin-sidebar--collapsed')).toBe(true)
    expect(root.querySelector('.admin-main')?.classList.contains('admin-main--collapsed')).toBe(true)

    click(root.querySelector('.logout-btn'))
    expect(apiMocks.logout).toHaveBeenCalledTimes(1)
    expect(onLogout).toHaveBeenCalledTimes(1)
  })
})

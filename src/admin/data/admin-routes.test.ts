// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest'

const navMocks = vi.hoisted(() => ({
  adminNavigate: vi.fn(),
}))

vi.mock('../admin.ts', () => ({
  adminNavigate: navMocks.adminNavigate,
}))

vi.mock('../components/AssetManager.ts', () => ({
  renderAssetManager: vi.fn(),
}))

vi.mock('../components/ArtworkManager.ts', () => ({
  renderArtworkManager: vi.fn(),
}))

vi.mock('../components/DocumentManager.ts', () => ({
  renderDocumentManager: vi.fn(),
}))

vi.mock('../components/EmbedManager.ts', () => ({
  renderEmbedManager: vi.fn(),
}))

vi.mock('../components/ImageManager.ts', () => ({
  renderImageManager: vi.fn(),
}))

vi.mock('../components/MarkdownEditor.ts', () => ({
  renderMarkdownEditor: vi.fn(),
}))

vi.mock('../components/WorkProcessManager.ts', () => ({
  renderWorkProcessManager: vi.fn(),
}))

import {
  adminRoutes,
  createAdminNavSections,
  defaultAdminRouteId,
  getAdminRoute,
} from './admin-routes.ts'

describe('admin route metadata', () => {
  it('exposes dashboard as the default route with renderer metadata', () => {
    const defaultRoute = getAdminRoute(defaultAdminRouteId)

    expect(defaultRoute?.id).toBe('dashboard')
    expect(defaultRoute?.title).toBe('Dashboard')
    expect(defaultRoute?.render).toBeInstanceOf(Function)
  })

  it('builds fresh layout nav sections from route metadata', () => {
    const onNavigate = vi.fn()
    const sections = createAdminNavSections(onNavigate)

    expect(sections.map(section => section.heading)).toEqual([
      'Overview',
      'Website Content',
      'Documents',
      'Tools',
    ])
    expect(sections.flatMap(section => section.items.map(item => item.id))).toEqual(
      adminRoutes.map(route => route.id),
    )
    expect(sections[0]?.items[0]).toMatchObject({
      id: 'dashboard',
      label: 'Dashboard',
      icon: 'fa-solid fa-gauge-high',
    })

    sections[3]?.items[0]?.onClick()

    expect(onNavigate).toHaveBeenCalledWith('images')
  })

  it('does not reuse mutable nav item objects between builds', () => {
    const first = createAdminNavSections(vi.fn())
    const second = createAdminNavSections(vi.fn())

    expect(first[0]).not.toBe(second[0])
    expect(first[0]?.items[0]).not.toBe(second[0]?.items[0])
  })
})

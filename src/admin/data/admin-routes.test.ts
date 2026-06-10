// @vitest-environment jsdom

import { readFileSync } from 'fs'
import { resolve } from 'path'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../react/AdminDashboardIsland.tsx', () => ({
  fetchDashboardStats: vi.fn(async () => ({ imageCount: 0, contentCount: 0, assetCount: 0, totalStorageBytes: 0 })),
  AdminDashboardIsland: vi.fn(() => null),
}))

vi.mock('../react/ArtworkManagerIsland.tsx', () => ({
  ArtworkManagerIsland: vi.fn(() => null),
}))

vi.mock('../react/AssetManagerIsland.tsx', () => ({
  AssetManagerIsland: vi.fn(() => null),
}))

vi.mock('../react/DocumentManagerIsland.tsx', () => ({
  fetchDocumentFolders: vi.fn(async () => []),
  DocumentManagerIsland: vi.fn(() => null),
}))

vi.mock('../react/EmbedManagerIsland.tsx', () => ({
  EmbedManagerIsland: vi.fn(() => null),
}))

vi.mock('../react/ImageManagerIsland.tsx', () => ({
  ImageManagerIsland: vi.fn(() => null),
}))

vi.mock('../react/MarkdownEditorIsland.tsx', () => ({
  MarkdownEditorIsland: vi.fn(() => null),
}))

vi.mock('../react/WorkProcessManagerIsland.tsx', () => ({
  WorkProcessManagerIsland: vi.fn(() => null),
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
    expect(defaultRoute?.Component).toBeInstanceOf(Function)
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

  it('owns admin pages through React route components instead of legacy DOM renderers', () => {
    const source = readFileSync(resolve(__dirname, 'admin-routes.ts'), 'utf8')

    expect(source).not.toContain('../components/ArtworkManager')
    expect(source).not.toContain('../components/DocumentManager')
    expect(source).not.toContain('../components/ImageManager')
    expect(adminRoutes.every(route => typeof route.Component === 'function')).toBe(true)
  })
})

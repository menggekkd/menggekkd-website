import { createElement, useEffect, useState, type ComponentType, type ReactElement } from 'react'
import type { AdminStats } from '../utils/api.ts'
import { AdminDashboardIsland, fetchDashboardStats } from '../react/AdminDashboardIsland.tsx'
import { ArtworkManagerIsland } from '../react/ArtworkManagerIsland.tsx'
import { AssetManagerIsland } from '../react/AssetManagerIsland.tsx'
import { DocumentManagerIsland, fetchDocumentFolders } from '../react/DocumentManagerIsland.tsx'
import { EmbedManagerIsland } from '../react/EmbedManagerIsland.tsx'
import { ImageManagerIsland } from '../react/ImageManagerIsland.tsx'
import { MarkdownEditorIsland } from '../react/MarkdownEditorIsland.tsx'
import { WorkProcessManagerIsland } from '../react/WorkProcessManagerIsland.tsx'
import type { DocFolder } from '../../shared/contracts/index.ts'

export type AdminRouteId =
  | 'dashboard'
  | 'artworks'
  | 'embeds'
  | 'workproc'
  | 'documents'
  | 'images'
  | 'editor'
  | 'assets'

export type AdminNavigateHandler = (navId: string) => void

export interface AdminNavItem {
  id: string
  label: string
  icon: string
  onClick: () => void
}

export interface AdminNavSection {
  heading?: string
  items: AdminNavItem[]
}

export interface AdminPageRenderOptions {
  onNavigate?: AdminNavigateHandler
}

export interface AdminRouteComponentProps extends AdminPageRenderOptions {}

export type AdminRouteComponent = ComponentType<AdminRouteComponentProps>

export interface AdminRoute {
  id: AdminRouteId
  section: string
  label: string
  title: string
  icon: string
  Component: AdminRouteComponent
}

export const defaultAdminRouteId: AdminRouteId = 'dashboard'

export const adminRoutes: AdminRoute[] = [
  {
    id: 'dashboard',
    section: 'Overview',
    label: 'Dashboard',
    title: 'Dashboard',
    icon: 'fa-solid fa-gauge-high',
    Component: DashboardRoute,
  },
  {
    id: 'artworks',
    section: 'Website Content',
    label: 'Artwork Gallery',
    title: 'Artwork Gallery',
    icon: 'fa-solid fa-paintbrush',
    Component: ArtworkManagerIsland,
  },
  {
    id: 'embeds',
    section: 'Website Content',
    label: 'Embedded Media',
    title: 'Embedded Media',
    icon: 'fa-solid fa-code',
    Component: EmbedManagerIsland,
  },
  {
    id: 'workproc',
    section: 'Website Content',
    label: 'Work Process',
    title: 'Work Process',
    icon: 'fa-solid fa-images',
    Component: WorkProcessManagerIsland,
  },
  {
    id: 'documents',
    section: 'Documents',
    label: 'Document Pages',
    title: 'Document Pages',
    icon: 'fa-solid fa-file-lines',
    Component: DocumentManagerRoute,
  },
  {
    id: 'images',
    section: 'Tools',
    label: 'Image Hosting',
    title: 'Image Hosting',
    icon: 'fa-solid fa-file-image',
    Component: ImageManagerRoute,
  },
  {
    id: 'editor',
    section: 'Tools',
    label: 'Markdown Editor',
    title: 'Markdown Editor',
    icon: 'fa-solid fa-file-pen',
    Component: MarkdownEditorIsland,
  },
  {
    id: 'assets',
    section: 'Tools',
    label: 'Asset Manager',
    title: 'Asset Manager',
    icon: 'fa-solid fa-store',
    Component: AssetManagerIsland,
  },
]

function DashboardRoute({ onNavigate }: AdminRouteComponentProps): ReactElement {
  const [stats, setStats] = useState<AdminStats | null>(null)

  useEffect(() => {
    let active = true

    fetchDashboardStats().then(nextStats => {
      if (active) setStats(nextStats)
    })

    return () => {
      active = false
    }
  }, [])

  return createElement(AdminDashboardIsland, { stats, onNavigate })
}

function DocumentManagerRoute(): ReactElement {
  const [folders, setFolders] = useState<DocFolder[] | null>(null)

  useEffect(() => {
    let active = true

    fetchDocumentFolders('docs')
      .then(nextFolders => {
        if (active) setFolders(nextFolders)
      })
      .catch(() => {
        if (active) setFolders([])
      })

    return () => {
      active = false
    }
  }, [])

  if (!folders) return createElement('div', { className: 'admin-loading-overlay' }, createElement('span', { className: 'admin-spinner' }))

  return createElement(DocumentManagerIsland, { initialFolders: folders })
}

function ImageManagerRoute(): ReactElement {
  return createElement(ImageManagerIsland, { ready: true })
}

export function getAdminRoute(navId: string): AdminRoute | undefined {
  return adminRoutes.find(route => route.id === navId)
}

export function createAdminNavSections(onNavigate: AdminNavigateHandler): AdminNavSection[] {
  const sections = new Map<string, AdminNavSection>()

  adminRoutes.forEach(route => {
    const section = sections.get(route.section) || { heading: route.section, items: [] }
    section.items.push({
      id: route.id,
      label: route.label,
      icon: route.icon,
      onClick: () => onNavigate(route.id),
    })
    sections.set(route.section, section)
  })

  return [...sections.values()]
}

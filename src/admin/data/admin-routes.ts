import { renderAssetManager } from '../components/AssetManager.ts'
import { renderArtworkManager } from '../components/ArtworkManager.ts'
import { renderDashboard } from '../components/AdminDashboard.ts'
import { renderDocumentManager } from '../components/DocumentManager.ts'
import { renderEmbedManager } from '../components/EmbedManager.ts'
import { renderImageManager } from '../components/ImageManager.ts'
import { renderMarkdownEditor } from '../components/MarkdownEditor.ts'
import { renderWorkProcessManager } from '../components/WorkProcessManager.ts'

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

export type AdminPageRenderer = (
  container: HTMLElement,
  options?: AdminPageRenderOptions,
) => Promise<void> | void

export interface AdminRoute {
  id: AdminRouteId
  section: string
  label: string
  title: string
  icon: string
  render: AdminPageRenderer
}

export const defaultAdminRouteId: AdminRouteId = 'dashboard'

export const adminRoutes: AdminRoute[] = [
  {
    id: 'dashboard',
    section: 'Overview',
    label: 'Dashboard',
    title: 'Dashboard',
    icon: 'fa-solid fa-gauge-high',
    render: renderDashboard,
  },
  {
    id: 'artworks',
    section: 'Website Content',
    label: 'Artwork Gallery',
    title: 'Artwork Gallery',
    icon: 'fa-solid fa-paintbrush',
    render: renderArtworkManager,
  },
  {
    id: 'embeds',
    section: 'Website Content',
    label: 'Embedded Media',
    title: 'Embedded Media',
    icon: 'fa-solid fa-code',
    render: renderEmbedManager,
  },
  {
    id: 'workproc',
    section: 'Website Content',
    label: 'Work Process',
    title: 'Work Process',
    icon: 'fa-solid fa-images',
    render: renderWorkProcessManager,
  },
  {
    id: 'documents',
    section: 'Documents',
    label: 'Document Pages',
    title: 'Document Pages',
    icon: 'fa-solid fa-file-lines',
    render: renderDocumentManager,
  },
  {
    id: 'images',
    section: 'Tools',
    label: 'Image Hosting',
    title: 'Image Hosting',
    icon: 'fa-solid fa-file-image',
    render: renderImageManager,
  },
  {
    id: 'editor',
    section: 'Tools',
    label: 'Markdown Editor',
    title: 'Markdown Editor',
    icon: 'fa-solid fa-file-pen',
    render: renderMarkdownEditor,
  },
  {
    id: 'assets',
    section: 'Tools',
    label: 'Asset Manager',
    title: 'Asset Manager',
    icon: 'fa-solid fa-store',
    render: renderAssetManager,
  },
]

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

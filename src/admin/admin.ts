/**
 * Admin Panel — Main Entry Point
 * ─────────────────────────────────────────────────────────────────────────────
 * Single-page admin dashboard with modular page rendering.
 * Not indexed, only accessible via /admin direct URL.
 */

import '../styles/variables.css'
import '../styles/reset.css'
import '../styles/typography.css'
import './styles/admin.css'
import '../styles/lightbox.css'
import '../styles/works.css'
import '../styles/work-process.css'
import { isAuthenticated } from './utils/api.ts'
import { initDataBridge } from './data/bridge.ts'
import { initImageStore } from './utils/api.ts'
import { renderLoginPage } from './components/AdminAuth.ts'
import { AdminLayout } from './components/AdminLayout.ts'
import type { NavSection } from './components/AdminLayout.ts'
import { renderDashboard } from './components/AdminDashboard.ts'
import { renderImageManager } from './components/ImageManager.ts'
import { renderMarkdownEditor } from './components/MarkdownEditor.ts'
import { renderAssetManager } from './components/AssetManager.ts'
import { renderArtworkManager } from './components/ArtworkManager.ts'
import { renderEmbedManager } from './components/EmbedManager.ts'
import { renderWorkProcessManager } from './components/WorkProcessManager.ts'
import { renderDocumentManager } from './components/DocumentManager.ts'
import { makeColumnsResizable } from './utils/TableResize.ts'

// ══════════════════════════════════════════════════════════════════════════════
// Navigation Configuration
// ══════════════════════════════════════════════════════════════════════════════

const navSections: NavSection[] = [
  {
    heading: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: 'fa-solid fa-gauge-high', onClick: () => {} },
    ],
  },
  {
    heading: 'Website Content',
    items: [
      { id: 'artworks',  label: 'Artwork Gallery', icon: 'fa-solid fa-paintbrush',        onClick: () => {} },
      { id: 'embeds',    label: 'Embedded Media',  icon: 'fa-solid fa-code',           onClick: () => {} },
      { id: 'workproc',  label: 'Work Process',    icon: 'fa-solid fa-images',    onClick: () => {} },
    ],
  },
  {
    heading: 'Documents',
    items: [
      { id: 'documents', label: 'Document Pages', icon: 'fa-solid fa-file-lines',     onClick: () => {} },
    ],
  },
  {
    heading: 'Tools',
    items: [
      { id: 'images',    label: 'Image Hosting',   icon: 'fa-solid fa-file-image',         onClick: () => {} },
      { id: 'editor',    label: 'Markdown Editor', icon: 'fa-solid fa-file-pen',  onClick: () => {} },
      { id: 'assets',    label: 'Asset Manager',   icon: 'fa-solid fa-store',    onClick: () => {} },
    ],
  },
]

// ══════════════════════════════════════════════════════════════════════════════
// Page Renderers Map
// ══════════════════════════════════════════════════════════════════════════════

type PageRenderer = (container: HTMLElement) => Promise<void>

const pageRenderers: Record<string, { title: string; render: PageRenderer }> = {
  dashboard: { title: 'Dashboard',         render: renderDashboard },
  artworks:  { title: 'Artwork Gallery',   render: renderArtworkManager },
  embeds:    { title: 'Embedded Media',    render: renderEmbedManager },
  workproc:  { title: 'Work Process',      render: renderWorkProcessManager },
  documents: { title: 'Document Pages',    render: renderDocumentManager },
  images:    { title: 'Image Hosting',     render: renderImageManager },
  editor:    { title: 'Markdown Editor',   render: renderMarkdownEditor },
  assets:    { title: 'Asset Manager',     render: renderAssetManager },
}

// ══════════════════════════════════════════════════════════════════════════════
// App Bootstrap
// ══════════════════════════════════════════════════════════════════════════════
// Global auth-expired handler — token cleared by bridge.ts on 401
// ══════════════════════════════════════════════════════════════════════════════

window.addEventListener('admin-auth-expired', () => {
  // Token already cleared by bridge.ts.
  // Destroy current layout and show login page (no full-page reload needed).
  const root = document.getElementById('admin-root')
  if (root) {
    adminLayout = null
    renderLoginPage(root, { onLoginSuccess: () => bootstrap() })
  }
})

// ══════════════════════════════════════════════════════════════════════════════
// Exported navigation — used by Dashboard Quick Actions & other components
// ══════════════════════════════════════════════════════════════════════════════

let adminLayout: AdminLayout | null = null

export function adminNavigate(navId: string): void {
  adminLayout?.navigateTo(navId)
}

// ══════════════════════════════════════════════════════════════════════════════
// Bootstrap
// ══════════════════════════════════════════════════════════════════════════════

async function bootstrap(): Promise<void> {
  const root = document.getElementById('admin-root')!
  if (!root) return

  await Promise.all([initDataBridge(), initImageStore()])

  if (!isAuthenticated()) {
    renderLoginPage(root, {
      onLoginSuccess: () => bootstrap(),
    })
    return
  }

  // Create layout first (before wiring nav onClick)
  adminLayout = new AdminLayout(root, navSections, () => {
    // On logout, re-render login page
    bootstrap()
  })

  // Wire up nav onClick handlers to render pages
  navSections.forEach(section => {
    section.items.forEach(item => {
      const page = pageRenderers[item.id]
      if (!page) return

      item.onClick = () => {
        adminLayout!.setTitle(page.title)
        const content = adminLayout!.getContentArea()
        content.innerHTML = '<div class="admin-loading-overlay"><span class="admin-spinner"></span></div>'
        page.render(content)
      }
    })
  })

  // Render dashboard by default
  adminLayout.setActive('dashboard')
  adminLayout.setTitle('Dashboard')
  renderDashboard(adminLayout.getContentArea())

  // Auto-apply column resize to all tables
  const observer = new MutationObserver(() => {
    document.querySelectorAll('.admin-table').forEach(t => {
      if (!t.hasAttribute('data-resizable')) {
        t.setAttribute('data-resizable', '')
        makeColumnsResizable(t as HTMLTableElement)
      }
    })
  })
  observer.observe(adminLayout.getContentArea(), { childList: true, subtree: true })
}

// ══════════════════════════════════════════════════════════════════════════════
// Start
// ══════════════════════════════════════════════════════════════════════════════

bootstrap()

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
import { setDefaultDashboardNavigate } from './components/AdminDashboard.ts'
import {
  createAdminNavSections,
  defaultAdminRouteId,
  getAdminRoute,
} from './data/admin-routes.ts'
import { makeColumnsResizable } from './utils/TableResize.ts'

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

function renderAdminRoute(navId: string, showLoading = true): void {
  const route = getAdminRoute(navId)
  if (!route || !adminLayout) return

  adminLayout.setTitle(route.title)
  const content = showLoading ? adminLayout.showLoading() : adminLayout.getContentArea()
  void route.render(content, { onNavigate: adminNavigate })
}

// ══════════════════════════════════════════════════════════════════════════════
// Bootstrap
// ══════════════════════════════════════════════════════════════════════════════

async function bootstrap(): Promise<void> {
  const root = document.getElementById('admin-root')!
  if (!root) return

  await Promise.all([initDataBridge(), initImageStore()])
  setDefaultDashboardNavigate(adminNavigate)

  if (!isAuthenticated()) {
    renderLoginPage(root, {
      onLoginSuccess: () => bootstrap(),
    })
    return
  }

  const navSections = createAdminNavSections(navId => renderAdminRoute(navId))

  adminLayout = new AdminLayout(root, navSections, () => {
    // On logout, re-render login page
    bootstrap()
  })

  // Render dashboard by default
  adminLayout.setActive(defaultAdminRouteId)
  renderAdminRoute(defaultAdminRouteId, false)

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

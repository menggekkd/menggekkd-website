import { getStats, getLocalImages, getLocalContent, getLocalAssets } from '../utils/api.ts'
import type { AdminStats } from '../utils/api.ts'
import { adminNavigate } from '../admin.ts'
import { getQuickActions } from '../data/quick-actions.ts'

export async function renderDashboard(container: HTMLElement): Promise<void> {
  container.innerHTML = '<div class="admin-loading-overlay"><span class="admin-spinner"></span> Loading...</div>'
  const stats = await fetchStats()

  container.innerHTML = `
    <div class="admin-stats-grid">
      <div class="admin-stat-card"><i class="fa-solid fa-images stat-icon"></i><div class="stat-value">${stats.imageCount}</div><div class="stat-label">Images</div></div>
      <div class="admin-stat-card"><i class="fa-solid fa-file-lines stat-icon"></i><div class="stat-value">${stats.contentCount}</div><div class="stat-label">Pages</div></div>
      <div class="admin-stat-card"><i class="fa-solid fa-box-archive stat-icon"></i><div class="stat-value">${stats.assetCount}</div><div class="stat-label">Assets</div></div>
      <div class="admin-stat-card"><i class="fa-solid fa-hard-drive stat-icon"></i><div class="stat-value">${fmt(stats.totalStorageBytes)}</div><div class="stat-label">Storage</div></div>
    </div>
    <div class="admin-card">
      <div class="admin-card-header"><h3>Quick Actions</h3></div>
      <div id="dash-quick-actions" style="display:flex;gap:10px;flex-wrap:wrap"></div>
    </div>
    <div class="admin-card"><div class="admin-card-header"><h3>Recent Content</h3></div><div id="dash-recent"></div></div>`

  // Render Quick Actions programmatically
  renderQuickActions()

  const recent = document.getElementById('dash-recent')!
  const items = getLocalContent().slice(0, 5)
  if (items.length === 0) {
    recent.innerHTML = '<div class="admin-empty-state" style="padding:32px"><i class="fa-solid fa-pen-to-square"></i><h3>No content yet</h3><p>Use the Markdown Editor or Document Pages to create your first content.</p></div>'
  } else {
    const t = document.createElement('table')
    t.className = 'admin-table'
    t.innerHTML = `<thead><tr><th>Slug</th><th>Title</th><th>Updated</th></tr></thead><tbody>${items.map(c => `<tr><td><code>${c.slug}</code></td><td>${c.title}</td><td>${new Date(c.updatedAt).toLocaleDateString()}</td></tr>`).join('')}</tbody>`
    const w = document.createElement('div')
    w.className = 'admin-table-wrap'
    w.appendChild(t)
    recent.appendChild(w)
  }
}

/** Render quick action buttons from the centralized registry */
function renderQuickActions(): void {
  const el = document.getElementById('dash-quick-actions')
  if (!el) return

  const actions = getQuickActions()
  el.innerHTML = ''

  for (const action of actions) {
    const btn = document.createElement('button')
    const cls = action.btnClass || 'admin-btn-primary'
    btn.className = `admin-btn ${cls}`
    btn.innerHTML = `<i class="${action.icon}"></i> ${action.label}`

    btn.addEventListener('click', () => {
      if (action.onClick) {
        action.onClick()
      } else if (action.navTarget) {
        adminNavigate(action.navTarget)
      }
    })

    el.appendChild(btn)
  }
}

async function fetchStats(): Promise<AdminStats> {
  try {
    return await getStats()
  } catch {
    const i = getLocalImages()
    const c = getLocalContent()
    const a = getLocalAssets()
    return {
      imageCount: i.length,
      contentCount: c.length,
      assetCount: a.length,
      totalStorageBytes: i.reduce((s, x) => s + x.size, 0),
    }
  }
}

function fmt(b: number): string {
  if (b === 0) return '0 B'
  const k = 1024
  const s = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(b) / Math.log(k))
  return parseFloat((b / Math.pow(k, i)).toFixed(1)) + ' ' + s[i]
}

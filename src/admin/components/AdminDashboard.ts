/**
 * AdminDashboard — Overview / Home page of admin panel
 * Shows stats cards and quick actions.
 */

import { getStats, getLocalImages, getLocalContent, getLocalAssets } from '../utils/api.ts'
import type { AdminStats } from '../utils/api.ts'

export async function renderDashboard(container: HTMLElement): Promise<void> {
  container.innerHTML = '<div class="admin-loading-overlay"><span class="admin-spinner"></span> Loading dashboard...</div>'

  const stats = await fetchStats()

  container.innerHTML = `
    <div class="admin-stats-grid">
      <div class="admin-stat-card">
        <i class="fa-solid fa-images stat-icon"></i>
        <div class="stat-value">${stats.imageCount}</div>
        <div class="stat-label">Images</div>
      </div>
      <div class="admin-stat-card">
        <i class="fa-solid fa-file-lines stat-icon"></i>
        <div class="stat-value">${stats.contentCount}</div>
        <div class="stat-label">Content Pages</div>
      </div>
      <div class="admin-stat-card">
        <i class="fa-solid fa-box-archive stat-icon"></i>
        <div class="stat-value">${stats.assetCount}</div>
        <div class="stat-label">Assets</div>
      </div>
      <div class="admin-stat-card">
        <i class="fa-solid fa-hard-drive stat-icon"></i>
        <div class="stat-value">${formatBytes(stats.totalStorageBytes)}</div>
        <div class="stat-label">Storage Used</div>
      </div>
    </div>

    <div class="admin-card">
      <div class="admin-card-header"><h3>Quick Actions</h3></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="admin-btn admin-btn-primary" onclick="document.querySelector('[data-nav=images]')?.click()">
          <i class="fa-solid fa-upload"></i> Upload Images
        </button>
        <button class="admin-btn admin-btn-secondary" onclick="document.querySelector('[data-nav=content]')?.click()">
          <i class="fa-solid fa-pen-to-square"></i> Edit Content
        </button>
        <button class="admin-btn admin-btn-secondary" onclick="document.querySelector('[data-nav=assets]')?.click()">
          <i class="fa-solid fa-folder-tree"></i> Manage Assets
        </button>
      </div>
    </div>

    <div class="admin-card">
      <div class="admin-card-header"><h3>Recent Content</h3></div>
      <div id="dashboard-recent-content"></div>
    </div>
  `

  // Populate recent content
  const recentEl = document.getElementById('dashboard-recent-content')!
  const contentItems = getLocalContent().slice(0, 5)
  if (contentItems.length === 0) {
    recentEl.innerHTML = '<div class="admin-empty-state"><p>No content yet. Use the Content Editor to create pages.</p></div>'
  } else {
    const table = document.createElement('table')
    table.className = 'admin-table'
    table.innerHTML = `
      <thead><tr><th>Slug</th><th>Title</th><th>Updated</th></tr></thead>
      <tbody>
        ${contentItems.map(c => `
          <tr>
            <td><code>${c.slug}</code></td>
            <td>${c.title}</td>
            <td>${new Date(c.updatedAt).toLocaleDateString()}</td>
          </tr>
        `).join('')}
      </tbody>
    `
    const wrap = document.createElement('div')
    wrap.className = 'admin-table-wrap'
    wrap.appendChild(table)
    recentEl.appendChild(wrap)
  }
}

async function fetchStats(): Promise<AdminStats> {
  try {
    return await getStats()
  } catch {
    // Fallback: compute stats from localStorage
    const images = getLocalImages()
    const content = getLocalContent()
    const assets = getLocalAssets()
    const totalBytes = images.reduce((sum, i) => sum + i.size, 0)
    return {
      imageCount: images.length,
      contentCount: content.length,
      assetCount: assets.length,
      totalStorageBytes: totalBytes,
    }
  }
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

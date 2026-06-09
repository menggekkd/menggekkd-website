import type { ReactElement } from 'react'
import { getQuickActions } from '../data/quick-actions.ts'
import { getLocalAssets, getLocalContent, getLocalImages, getStats } from '../utils/api.ts'
import type { AdminStats } from '../utils/api.ts'

export type AdminDashboardNavigateHandler = (navId: string) => void

export async function fetchDashboardStats(): Promise<AdminStats> {
  try {
    return await getStats()
  } catch {
    const images = getLocalImages()
    const content = getLocalContent()
    const assets = getLocalAssets()
    return {
      imageCount: images.length,
      contentCount: content.length,
      assetCount: assets.length,
      totalStorageBytes: images.reduce((sum, image) => sum + image.size, 0),
    }
  }
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const base = 1024
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.floor(Math.log(bytes) / Math.log(base))
  return `${parseFloat((bytes / Math.pow(base, index)).toFixed(1))} ${units[index]}`
}

interface AdminDashboardIslandProps {
  stats: AdminStats | null
  onNavigate?: AdminDashboardNavigateHandler
}

export function AdminDashboardIsland({ stats, onNavigate }: AdminDashboardIslandProps): ReactElement {
  const recentContent = getLocalContent().slice(0, 5)
  const actions = getQuickActions()

  if (!stats) {
    return (
      <div data-react-island="admin-dashboard">
        <div className="admin-loading-overlay"><span className="admin-spinner" /> Loading...</div>
      </div>
    )
  }

  return (
    <div data-react-island="admin-dashboard">
      <div className="admin-stats-grid">
        <StatCard icon="fa-solid fa-images stat-icon" value={String(stats.imageCount)} label="Images" />
        <StatCard icon="fa-solid fa-file-lines stat-icon" value={String(stats.contentCount)} label="Pages" />
        <StatCard icon="fa-solid fa-box-archive stat-icon" value={String(stats.assetCount)} label="Assets" />
        <StatCard icon="fa-solid fa-hard-drive stat-icon" value={formatBytes(stats.totalStorageBytes)} label="Storage" />
      </div>
      <div className="admin-card">
        <div className="admin-card-header"><h3>Quick Actions</h3></div>
        <div id="dash-quick-actions" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {actions.map(action => {
            const buttonClass = action.btnClass || 'admin-btn-primary'
            return (
              <button
                className={`admin-btn ${buttonClass}`}
                key={action.id}
                type="button"
                onClick={() => {
                  if (action.onClick) action.onClick()
                  else if (action.navTarget) onNavigate?.(action.navTarget)
                }}
              >
                <i className={action.icon} /> {action.label}
              </button>
            )
          })}
        </div>
      </div>
      <div className="admin-card">
        <div className="admin-card-header"><h3>Recent Content</h3></div>
        <div id="dash-recent">
          {recentContent.length === 0 ? (
            <div className="admin-empty-state" style={{ padding: 32 }}>
              <i className="fa-solid fa-pen-to-square" />
              <h3>No content yet</h3>
              <p>Use the Markdown Editor or Document Pages to create your first content.</p>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Slug</th>
                    <th>Title</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {recentContent.map(content => (
                    <tr key={content.slug}>
                      <td><code>{content.slug}</code></td>
                      <td>{content.title}</td>
                      <td>{new Date(content.updatedAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

interface StatCardProps {
  icon: string
  value: string
  label: string
}

function StatCard({ icon, value, label }: StatCardProps): ReactElement {
  return (
    <div className="admin-stat-card">
      <i className={icon} />
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  )
}

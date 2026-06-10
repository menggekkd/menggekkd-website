import type { ReactElement } from 'react'
import type { EmbedItem } from '../../../data/embeds.ts'
import { embedTitle, shortUrl } from './helpers.ts'

interface EmbedListProps {
  embeds: EmbedItem[]
  onCreate: () => void
  onDelete: (id: string) => void
  onEdit: (id: string) => void
  onExport: () => void
}

export function EmbedList({ embeds, onCreate, onDelete, onEdit, onExport }: EmbedListProps): ReactElement {
  return (
    <div className="admin-card">
      <div className="admin-card-header">
        <h3><i className="fa-solid fa-code" /> Embedded Media</h3>
        <div className="admin-toolbar">
          <span style={{ fontSize: '0.82rem', color: 'var(--a-text-2)' }}>{embeds.length} embeds</span>
          <button className="admin-btn admin-btn-secondary admin-btn-sm" id="em-export-btn" type="button" onClick={onExport}>
            <i className="fa-solid fa-download" /> Export
          </button>
          <button className="admin-btn admin-btn-primary admin-btn-sm" id="em-new-btn" type="button" onClick={onCreate}>
            <i className="fa-solid fa-plus" /> New
          </button>
        </div>
      </div>
      <div className="admin-table-wrap" id="em-table-container">
        {embeds.length === 0 ? (
          <div className="admin-empty-state">
            <i className="fa-solid fa-code" />
            <h3>No embeds yet</h3>
            <p>Add your first embedded media (YouTube, Bilibili, Sketchfab) to showcase videos and 3D models.</p>
            <button className="admin-btn admin-btn-primary" id="em-empty-new-btn" type="button" onClick={onCreate}>
              <i className="fa-solid fa-plus" /> Create First Embed
            </button>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Type</th>
                <th>Title</th>
                <th>URL</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {embeds.map(embed => (
                <tr key={embed.id}>
                  <td><code style={{ fontSize: '0.7rem' }}>{embed.id}</code></td>
                  <td>
                    <span style={{ fontSize: '0.68rem', color: 'var(--a-accent)', fontWeight: 600, textTransform: 'uppercase' }}>
                      {embed.type}
                    </span>
                  </td>
                  <td>{embedTitle(embed)}</td>
                  <td><code style={{ fontSize: '0.68rem' }}>{shortUrl(embed.iframeUrl)}</code></td>
                  <td>
                    <button className="admin-btn admin-btn-secondary admin-btn-xs em-edit-btn" type="button" data-id={embed.id} onClick={() => onEdit(embed.id)}>
                      <i className="fa-solid fa-pen" />
                    </button>
                    <button className="admin-btn admin-btn-danger admin-btn-xs em-del-btn" type="button" data-id={embed.id} onClick={() => onDelete(embed.id)}>
                      <i className="fa-solid fa-trash" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

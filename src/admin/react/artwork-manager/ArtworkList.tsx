import { type ReactElement } from 'react'
import type { Artwork } from '../../../data/artworks.ts'
import { localizedText } from './helpers.ts'

interface ArtworkListProps {
  artworks: Artwork[]
  onNew: () => void
  onExport: () => void
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}

export function ArtworkList({ artworks, onNew, onExport, onEdit, onDelete }: ArtworkListProps): ReactElement {
  return (
    <div className="admin-card">
      <div className="admin-card-header">
        <h3><i className="fa-solid fa-paintbrush" /> Artwork Gallery</h3>
        <div className="admin-toolbar">
          <span style={{ fontSize: '0.82rem', color: 'var(--a-text-2)' }}>{artworks.length} artworks</span>
          <button className="admin-btn admin-btn-secondary admin-btn-sm" id="aw-export-btn" type="button" onClick={onExport}>
            <i className="fa-solid fa-download" /> Export
          </button>
          <button className="admin-btn admin-btn-primary admin-btn-sm" id="aw-new-btn" type="button" onClick={onNew}>
            <i className="fa-solid fa-plus" /> New
          </button>
        </div>
      </div>
      <div className="admin-table-wrap" id="aw-table-container">
        {artworks.length === 0 ? (
          <div className="admin-empty-state">
            <i className="fa-solid fa-palette" />
            <h3>No artworks yet</h3>
            <p>Add your first artwork to populate the portfolio gallery.</p>
            <button className="admin-btn admin-btn-primary" id="aw-empty-new-btn" type="button" onClick={onNew}>
              <i className="fa-solid fa-plus" /> Create First Artwork
            </button>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th />
                <th>ID</th>
                <th>Title</th>
                <th>Category</th>
                <th>Date</th>
                <th>Featured</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {artworks.map(artwork => (
                <tr key={artwork.id}>
                  <td style={{ width: 44 }}>
                    <img
                      src={artwork.thumbnail}
                      style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 6 }}
                      onError={event => {
                        event.currentTarget.style.display = 'none'
                      }}
                      alt=""
                    />
                  </td>
                  <td><code style={{ fontSize: '0.7rem' }}>{artwork.id}</code></td>
                  <td>{localizedText(artwork.title)}</td>
                  <td>
                    <span style={{ textTransform: 'uppercase', fontSize: '0.68rem', color: 'var(--a-accent)', fontWeight: 600 }}>
                      {artwork.category}
                    </span>
                  </td>
                  <td className="col-mono">{artwork.date}</td>
                  <td>
                    <i
                      className={artwork.featured ? 'fa-solid fa-star' : 'fa-regular fa-star'}
                      style={{ color: artwork.featured ? 'var(--a-warning)' : 'var(--a-text-3)' }}
                    />
                  </td>
                  <td>
                    <button className="admin-btn admin-btn-secondary admin-btn-xs aw-edit-btn" type="button" data-id={artwork.id} onClick={() => onEdit(artwork.id)}>
                      <i className="fa-solid fa-pen" />
                    </button>
                    <button className="admin-btn admin-btn-danger admin-btn-xs aw-del-btn" type="button" data-id={artwork.id} onClick={() => onDelete(artwork.id)}>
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

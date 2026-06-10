import type { ReactElement } from 'react'
import type { AdminDocument, DocFolder } from '../../data/bridge.ts'
import { sectionLabel, titleText, visibilityBadge } from './helpers.tsx'
import type { Section } from './types.ts'

interface DocumentListProps {
  currentSection: Section
  docs: AdminDocument[]
  folders: DocFolder[]
  selectedSlugs: Set<string>
  allSelected: boolean
  onSelect: (slug: string) => void
  onSelectAll: () => void
  onEdit: (slug: string) => void
  onView: (slug: string) => void
  onDelete: (slug: string) => void
}

export function DocumentList({ currentSection, docs, folders, selectedSlugs, allSelected, onSelect, onSelectAll, onEdit, onView, onDelete }: DocumentListProps): ReactElement {
  if (docs.length === 0) {
    return (
      <div className="admin-empty-state">
        <i className="fa-solid fa-file-circle-plus" />
        <h3>No documents</h3>
        <p>Create your first document in {sectionLabel(currentSection)}.</p>
      </div>
    )
  }

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th style={{ width: 40 }}>
              <div className={`admin-table-check dm-sel-all${allSelected ? ' checked' : ''}`} id="dm-sel-all" onClick={onSelectAll}><i className="fa-solid fa-circle-check" /></div>
            </th>
            <th>Slug</th>
            <th>Title</th>
            <th>Folders</th>
            <th>Visibility</th>
            <th>Updated</th>
            <th style={{ width: 120 }} />
          </tr>
        </thead>
        <tbody>
          {docs.map(document => {
            const folderNames = (document.folders || []).map(folderId => folders.find(folder => folder.id === folderId)?.name || folderId).filter(Boolean)
            const selected = selectedSlugs.has(document.slug)
            return (
              <tr key={document.slug}>
                <td>
                  <div className={`admin-table-check dm-sel-check${selected ? ' checked' : ''}`} data-slug={document.slug} onClick={() => onSelect(document.slug)}>
                    <i className="fa-solid fa-circle-check" />
                  </div>
                </td>
                <td><code>{document.slug}</code></td>
                <td>{titleText(document)}</td>
                <td>
                  {folderNames.length > 0 ? folderNames.map(name => <span className="doc-folder-badge" key={name}>{name}</span>) : <span style={{ color: 'var(--a-text-3)' }}>-</span>}
                </td>
                <td>{visibilityBadge(document.visibility)}</td>
                <td className="col-mono">{new Date(document.updatedAt).toLocaleDateString()}</td>
                <td>
                  <button className="admin-btn admin-btn-secondary admin-btn-xs dm-edit-btn" type="button" data-slug={document.slug} title="Edit" onClick={() => onEdit(document.slug)}><i className="fa-solid fa-pen" /></button>
                  <button className="admin-btn admin-btn-secondary admin-btn-xs dm-view-btn" type="button" data-slug={document.slug} title="View" onClick={() => onView(document.slug)}><i className="fa-solid fa-arrow-up-right-from-square" /></button>
                  <button className="admin-btn admin-btn-danger admin-btn-xs dm-del-btn" type="button" data-slug={document.slug} title="Delete" onClick={() => onDelete(document.slug)}><i className="fa-solid fa-trash" /></button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

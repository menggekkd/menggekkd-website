import type { ReactElement } from 'react'
import type { DocFolder } from '../../data/bridge.ts'

interface FolderTreeProps {
  folders: DocFolder[]
  currentFolderId: string
  onSelectFolder: (folderId: string) => void
  onRenameFolder: (folderId: string) => void
  onCreateSubfolder: (folderId: string) => void
  onDeleteFolder: (folderId: string) => void
}

export function FolderTree({
  folders,
  currentFolderId,
  onSelectFolder,
  onRenameFolder,
  onCreateSubfolder,
  onDeleteFolder,
}: FolderTreeProps): ReactElement {
  return (
    <ul className="admin-im-folder-tree" id="dm-folder-tree">
      <li className={`admin-im-folder-item${!currentFolderId ? ' active' : ''}`} data-folder-id="" style={{ paddingLeft: 12, cursor: 'pointer' }} onClick={() => onSelectFolder('')}>
        <span style={{ width: 14, flexShrink: 0 }} />
        <i className="fa-solid fa-layer-group" style={{ fontSize: '0.85rem', color: 'var(--a-accent)', flexShrink: 0 }} />
        <span style={{ flex: 1, fontWeight: 600 }}>All Documents</span>
      </li>
      {folders.length === 0 ? (
        <li style={{ padding: 8, color: 'var(--a-text-3)', fontSize: '0.78rem' }}>No folders</li>
      ) : folders.map(folder => (
        <FolderRow
          key={folder.id}
          folder={folder}
          active={folder.id === currentFolderId}
          onSelect={() => onSelectFolder(folder.id)}
          onRename={() => onRenameFolder(folder.id)}
          onSubfolder={() => onCreateSubfolder(folder.id)}
          onDelete={() => onDeleteFolder(folder.id)}
        />
      ))}
    </ul>
  )
}

interface FolderRowProps {
  folder: DocFolder
  active: boolean
  onSelect: () => void
  onRename: () => void
  onSubfolder: () => void
  onDelete: () => void
}

function FolderRow({ folder, active, onSelect, onRename, onSubfolder, onDelete }: FolderRowProps): ReactElement {
  return (
    <li className={`admin-im-folder-item${active ? ' active' : ''}`} data-folder-id={folder.id} style={{ paddingLeft: 12, cursor: 'pointer' }} onClick={onSelect}>
      <span style={{ width: 14, flexShrink: 0 }} />
      <i className={`fa-solid fa-folder${active ? '-open' : ''}`} style={{ fontSize: '0.85rem', color: 'var(--a-accent)', flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{folder.name}</span>
      <button className="admin-btn-icon" type="button" title="Rename" onClick={event => { event.stopPropagation(); onRename() }}><i className="fa-solid fa-pen" /></button>
      <button className="admin-btn-icon" type="button" title="New Sub-folder" onClick={event => { event.stopPropagation(); onSubfolder() }}><i className="fa-solid fa-folder-plus" /></button>
      <button className="admin-btn-icon" type="button" title="Delete" style={{ color: 'var(--a-danger)' }} onClick={event => { event.stopPropagation(); onDelete() }}><i className="fa-solid fa-trash" /></button>
    </li>
  )
}

import { Fragment, type ReactElement } from 'react'
import type { ImageFolder } from '../../utils/api.ts'

interface ImageFolderTreeProps {
  folders: ImageFolder[]
  folderCounts: Map<string, number>
  currentFolder: string
  folderSearchQuery: string
  imageCount: number
  onCreateFolder: () => void
  onFolderSearchChange: (query: string) => void
  onSelectFolder: (folderName: string) => void
  onFolderContextMenu: (x: number, y: number, folderId: string) => void
}

export function ImageFolderTree({
  folders,
  folderCounts,
  currentFolder,
  folderSearchQuery,
  imageCount,
  onCreateFolder,
  onFolderSearchChange,
  onSelectFolder,
  onFolderContextMenu,
}: ImageFolderTreeProps): ReactElement {
  function renderFolderBranch(folder: ImageFolder, depth: number): ReactElement {
    const children = folders.filter(item => item.parentId === folder.id)
    return (
      <Fragment key={folder.id}>
        {renderFolderItem(folder, depth)}
        {children.map(child => renderFolderBranch(child, depth + 1))}
      </Fragment>
    )
  }

  function renderFolderItem(folder: ImageFolder, depth: number): ReactElement {
    const hasChildren = folders.some(item => item.parentId === folder.id)
    const isActive = currentFolder === folder.name
    return (
      <li
        className={`admin-im-folder-item ${isActive ? 'active' : ''}`}
        data-folder={folder.name}
        data-folder-id={folder.id}
        key={folder.id}
        onClick={event => {
          if ((event.target as HTMLElement).closest('button')) return
          onSelectFolder(folder.name)
        }}
        onContextMenu={event => {
          event.preventDefault()
          onFolderContextMenu(event.clientX, event.clientY, folder.id)
        }}
      >
        <span style={{ paddingLeft: depth * 16 }}>
          <i className={`fa-solid fa-folder${isActive ? '-open' : hasChildren ? '-tree' : ''}`} />
          <span>{folder.name}</span>
          <span className="admin-im-folder-count">{folderCounts.get(folder.name) || 0}</span>
        </span>
      </li>
    )
  }

  return (
    <aside className="admin-im-sidebar" id="im-sidebar">
      <div className="admin-im-sidebar-header">
        <h4><i className="fa-solid fa-folder-tree" /> Folders</h4>
        <button className="admin-btn-icon" id="im-folder-add" title="New Folder" type="button" onClick={onCreateFolder}>
          <i className="fa-solid fa-plus" />
        </button>
      </div>
      <div className="admin-im-sidebar-search">
        <i className="fa-solid fa-magnifying-glass" />
        <input
          className="admin-search-input"
          id="im-folder-search"
          type="text"
          placeholder="Filter folders..."
          value={folderSearchQuery}
          onInput={event => onFolderSearchChange(event.currentTarget.value.toLowerCase())}
        />
      </div>
      <ul className="admin-im-folder-tree" id="im-folder-tree">
        <li className={`admin-im-folder-item ${currentFolder === '' ? 'active' : ''}`} data-folder="" onClick={() => onSelectFolder('')}>
          <span><i className="fa-solid fa-images" /><span>All Images</span><span className="admin-im-folder-count">{imageCount}</span></span>
        </li>
        {folderSearchQuery
          ? folders
            .filter(folder => folder.name.toLowerCase().includes(folderSearchQuery))
            .map(folder => renderFolderItem(folder, 0))
          : folders
            .filter(folder => (folder.parentId || null) === null)
            .map(folder => renderFolderBranch(folder, 0))}
      </ul>
    </aside>
  )
}

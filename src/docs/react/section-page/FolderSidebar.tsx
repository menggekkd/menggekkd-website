import type { ReactElement } from 'react'
import { t } from '../../i18n.ts'
import type { SectionModelDoc, SectionModelFolder } from '../../sectionModels.ts'

export function FolderSidebar({
  allCount,
  allLabel,
  byFolder,
  folders,
  iconSize,
  rootFolders,
  uncatIconSize,
  uncategorized,
}: {
  allCount: number
  allLabel: string
  byFolder: Map<string, SectionModelDoc[]>
  folders: SectionModelFolder[]
  iconSize: string
  rootFolders: SectionModelFolder[]
  uncatIconSize: string
  uncategorized: SectionModelDoc[]
}): ReactElement {
  return (
    <aside className="dp-docs-sidebar">
      <div className="dp-sidebar-header">
        <h3><i className="fa-solid fa-layer-group" /> {t('folder.title')}</h3>
        <span className="dp-sidebar-header-count">{rootFolders.length}</span>
      </div>
      <ul className="dp-sidebar-tree">
        {rootFolders.map(folder => (
          <FolderTreeItem byFolder={byFolder} folder={folder} folders={folders} iconSize={iconSize} key={folder.id} />
        ))}
        {uncategorized.length > 0 ? (
          <li className="dp-sidebar-folder has-docs">
            <span className="dp-sidebar-folder-link" data-folder-id="__uncat__">
              <i className="fa-solid fa-ellipsis" style={{ color: 'var(--color-text-disabled)', fontSize: uncatIconSize }} />
              <span>{t('folder.uncategorized')}</span>
              <span className="dp-sidebar-count">{uncategorized.length}</span>
            </span>
          </li>
        ) : null}
      </ul>
      {allCount > 0 ? (
        <div className="dp-sidebar-all">
          <span className="dp-sidebar-folder-link is-active" data-folder-id="__all__">
            <i className="fa-solid fa-grid-2" style={{ fontSize: iconSize }} />
            <span>{allLabel}</span>
            <span className="dp-sidebar-count">{allCount}</span>
          </span>
        </div>
      ) : null}
    </aside>
  )
}

function FolderTreeItem({
  byFolder,
  folder,
  folders,
  iconSize,
}: {
  byFolder: Map<string, SectionModelDoc[]>
  folder: SectionModelFolder
  folders: SectionModelFolder[]
  iconSize: string
}): ReactElement {
  const count = (byFolder.get(folder.id) || []).length
  const children = folders.filter(child => child.parentId === folder.id)

  return (
    <li className={`dp-sidebar-folder${count > 0 ? ' has-docs' : ''}`}>
      <span className="dp-sidebar-folder-link" data-folder-id={folder.id}>
        <i className={`fa-solid fa-folder${count > 0 ? '-open' : ''}`} style={{ color: 'var(--color-accent)', fontSize: iconSize }} />
        <span>{folder.name}</span>
        {count > 0 ? <span className="dp-sidebar-count">{count}</span> : null}
      </span>
      {children.length > 0 ? (
        <ul className="dp-sidebar-sub">
          {children.map(child => <FolderTreeItem byFolder={byFolder} folder={child} folders={folders} iconSize={iconSize} key={child.id} />)}
        </ul>
      ) : null}
    </li>
  )
}

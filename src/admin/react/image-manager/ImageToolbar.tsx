import { type ReactElement } from 'react'
import type { ViewMode } from './types.ts'

interface ImageToolbarProps {
  currentFolder: string
  visibleCount: number
  viewMode: ViewMode
  searchQuery: string
  selectedCount: number
  visibleImageIds: string[]
  onSearchChange: (query: string) => void
  onClearSearch: () => void
  onViewModeChange: (mode: ViewMode) => void
  onUploadClick: () => void
  onBatchMove: () => void
  onBatchRemoveFolder: () => void
  onBatchTag: () => void
  onToggleAll: (ids: string[]) => void
  onBatchDelete: () => void
}

export function ImageToolbar({
  currentFolder,
  visibleCount,
  viewMode,
  searchQuery,
  selectedCount,
  visibleImageIds,
  onSearchChange,
  onClearSearch,
  onViewModeChange,
  onUploadClick,
  onBatchMove,
  onBatchRemoveFolder,
  onBatchTag,
  onToggleAll,
  onBatchDelete,
}: ImageToolbarProps): ReactElement {
  return (
    <>
      <div className="admin-card-header" style={{ flexWrap: 'nowrap' }}>
        <h3 style={{ flexShrink: 0 }}><i className="fa-solid fa-file-image" /> <span id="im-title">{currentFolder || 'Image Library'}</span></h3>
        <div className="admin-toolbar" style={{ flex: 1, justifyContent: 'flex-end', gap: 12 }}>
          <div className="admin-search-wrap">
            <i className="fa-solid fa-magnifying-glass" />
            <input
              className="admin-search-input"
              id="im-search"
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onInput={event => onSearchChange(event.currentTarget.value)}
            />
            {searchQuery ? (
              <button className="admin-search-clear" id="im-search-clear" type="button" onClick={onClearSearch}>
                <i className="fa-solid fa-xmark" />
              </button>
            ) : null}
          </div>
          <div className="admin-toolbar" style={{ gap: 8 }} id="im-actions">
            <span id="im-count" style={{ fontSize: '0.82rem', color: 'var(--a-text-2)' }}>{visibleCount} images</span>
            <button className={`admin-btn-icon${viewMode === 'grid' ? ' active' : ''}`} id="im-view-grid" title="Grid view" type="button" onClick={() => onViewModeChange('grid')}>
              <i className="fa-solid fa-table-cells" />
            </button>
            <button className={`admin-btn-icon${viewMode === 'list' ? ' active' : ''}`} id="im-view-list" title="List view" type="button" onClick={() => onViewModeChange('list')}>
              <i className="fa-solid fa-list" />
            </button>
            <button className="admin-btn admin-btn-primary admin-btn-sm" id="im-upload-btn" type="button" onClick={onUploadClick}>
              <i className="fa-solid fa-upload" /> Upload
            </button>
          </div>
        </div>
      </div>
      <div className="admin-im-batch" id="im-batch" style={{ display: selectedCount > 0 ? 'flex' : 'none' }}>
        <span id="im-batch-count">{selectedCount} selected</span>
        <button className="admin-btn admin-btn-sm" id="im-batch-move" type="button" onClick={onBatchMove}><i className="fa-solid fa-folder-plus" /> Add to Folder</button>
        <button className="admin-btn admin-btn-sm" id="im-batch-rmfolder" type="button" onClick={onBatchRemoveFolder}><i className="fa-solid fa-folder-minus" /> Remove from Folder</button>
        <button className="admin-btn admin-btn-sm" id="im-batch-tag" type="button" onClick={onBatchTag}><i className="fa-solid fa-tags" /> Tag</button>
        <button className="admin-btn admin-btn-sm" id="im-batch-selectall" type="button" onClick={() => onToggleAll(visibleImageIds)}><i className="fa-solid fa-check-double" /> Select All</button>
        <button className="admin-btn admin-btn-sm admin-btn-danger" id="im-batch-del" type="button" onClick={onBatchDelete}><i className="fa-solid fa-trash" /> Delete</button>
      </div>
    </>
  )
}

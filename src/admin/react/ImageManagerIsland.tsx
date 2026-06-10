import { useMemo, useRef, useState, type ReactElement } from 'react'
import { showToast } from '../components/Toast.ts'
import {
  getCachedFolders,
  getCachedImages,
  uploadImagesToAPI,
} from '../utils/api.ts'
import { ImageEditorModal } from './image-manager/ImageEditorModal.tsx'
import { ImageFolderTree } from './image-manager/ImageFolderTree.tsx'
import { ImageGrid } from './image-manager/ImageGrid.tsx'
import { ImageList } from './image-manager/ImageList.tsx'
import { ImageToolbar } from './image-manager/ImageToolbar.tsx'
import { UploadZone } from './image-manager/UploadZone.tsx'
import { matchesSearch, openLightboxAdapter } from './image-manager/helpers.ts'
import type { ImageManagerIslandProps, ViewMode } from './image-manager/types.ts'
import { useFolderActions } from './image-manager/useFolderActions.ts'
import { useImageActions } from './image-manager/useImageActions.ts'

export function ImageManagerIsland({ ready = true }: ImageManagerIslandProps): ReactElement {
  const [version, setVersion] = useState(0)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [currentFolder, setCurrentFolder] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [searchQuery, setSearchQuery] = useState('')
  const [folderSearchQuery, setFolderSearchQuery] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [editingImageId, setEditingImageId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function refresh(): void {
    setVersion(value => value + 1)
  }

  const images = useMemo(() => (ready ? getCachedImages() : []), [ready, version])
  const folders = useMemo(() => (ready ? getCachedFolders() : []), [ready, version])
  const folderCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const image of images) {
      for (const folder of image.folders || []) counts.set(folder, (counts.get(folder) || 0) + 1)
    }
    return counts
  }, [images])

  const visibleImages = useMemo(() => {
    const scopedImages = currentFolder
      ? images.filter(image => (image.folders || []).includes(currentFolder))
      : images
    return scopedImages.filter(image => matchesSearch(image, searchQuery.trim().toLowerCase()))
  }, [currentFolder, images, searchQuery])

  const activeImage = editingImageId ? images.find(image => image.id === editingImageId) ?? null : null
  const { createFolder, showFolderContextMenu } = useFolderActions({ refresh, setCurrentFolder })
  const { batchDelete, batchMove, batchRemoveFolder, batchTag, showImageContextMenu } = useImageActions({
    currentFolder,
    selectedIds,
    refresh,
    setEditingImageId,
    setSelectedIds,
  })

  function selectFolder(folderName: string): void {
    setCurrentFolder(folderName)
    setSelectedIds(new Set())
  }

  function toggleSelect(id: string): void {
    setSelectedIds(value => {
      const next = new Set(value)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll(ids: string[]): void {
    setSelectedIds(value => {
      const allSelected = ids.length > 0 && ids.every(id => value.has(id))
      return allSelected ? new Set() : new Set(ids)
    })
  }

  async function uploadFiles(fileList: FileList | null): Promise<void> {
    if (!fileList) return
    const files = Array.from(fileList).filter(file => file.type.startsWith('image/') && file.size <= 10 * 1024 * 1024)
    if (files.length === 0) return

    setIsUploading(true)
    try {
      const uploaded = await uploadImagesToAPI(files, currentFolder ? [currentFolder] : [])
      if (uploaded.length > 0) {
        showToast(`Uploaded ${uploaded.length} image(s)`, 'success')
        refresh()
      }
    } finally {
      setIsUploading(false)
    }
  }

  const emptyMessage = searchQuery
    ? `No results for "${searchQuery}"${currentFolder ? ` in "${currentFolder}"` : ''}`
    : `No images${currentFolder ? ` in "${currentFolder}"` : ''}`

  return (
    <div data-react-island="image-manager">
      <div className="admin-im-layout">
        <ImageFolderTree
          folders={folders}
          folderCounts={folderCounts}
          currentFolder={currentFolder}
          folderSearchQuery={folderSearchQuery}
          imageCount={images.length}
          onCreateFolder={() => void createFolder(null)}
          onFolderSearchChange={setFolderSearchQuery}
          onSelectFolder={selectFolder}
          onFolderContextMenu={showFolderContextMenu}
        />
        <main className="admin-im-main">
          <div className="admin-card" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <ImageToolbar
              currentFolder={currentFolder}
              visibleCount={visibleImages.length}
              viewMode={viewMode}
              searchQuery={searchQuery}
              selectedCount={selectedIds.size}
              visibleImageIds={visibleImages.map(image => image.id)}
              onSearchChange={setSearchQuery}
              onClearSearch={() => setSearchQuery('')}
              onViewModeChange={setViewMode}
              onUploadClick={() => fileInputRef.current?.click()}
              onBatchMove={batchMove}
              onBatchRemoveFolder={batchRemoveFolder}
              onBatchTag={batchTag}
              onToggleAll={toggleAll}
              onBatchDelete={batchDelete}
            />
            <UploadZone
              inputRef={fileInputRef}
              isUploading={isUploading}
              isEmptyLibrary={images.length === 0}
              ready={ready}
              onUploadFiles={fileList => void uploadFiles(fileList)}
            />
            <div id="im-grid-container" style={{ marginTop: 14, flex: 1, minHeight: 0 }}>
              {visibleImages.length === 0 ? (
                <div className="admin-empty-state">
                  <i className="fa-solid fa-magnifying-glass" />
                  <h3>{ready ? emptyMessage : 'Loading images...'}</h3>
                  <p>{searchQuery ? 'Try a different search term.' : 'Drop files above or click Upload to get started.'}</p>
                </div>
              ) : viewMode === 'list' ? (
                <ImageList
                  images={visibleImages}
                  selectedIds={selectedIds}
                  onToggle={toggleSelect}
                  onToggleAll={toggleAll}
                  onOpen={image => openLightboxAdapter(image, visibleImages)}
                  onContextMenu={showImageContextMenu}
                />
              ) : (
                <ImageGrid
                  images={visibleImages}
                  selectedIds={selectedIds}
                  onToggle={toggleSelect}
                  onOpen={image => openLightboxAdapter(image, visibleImages)}
                  onContextMenu={showImageContextMenu}
                />
              )}
            </div>
          </div>
        </main>
      </div>
      <div id="im-modal-container">
        {activeImage ? (
          <ImageEditorModal
            image={activeImage}
            folders={folders}
            onClose={() => setEditingImageId(null)}
            onSaved={() => {
              setEditingImageId(null)
              refresh()
            }}
          />
        ) : null}
      </div>
    </div>
  )
}

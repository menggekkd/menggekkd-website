import { useMemo, useRef, useState, type ReactElement } from 'react'
import { showToast } from '../components/Toast.ts'
import { createContextMenu, type MenuItem } from '../components/ContextMenu.ts'
import {
  addLocalFolder,
  deleteImageViaAPI,
  getCachedFolders,
  getCachedImages,
  moveImagesToFolder,
  removeImageFromFolder,
  removeLocalFolder,
  removeLocalImage,
  renameFolderViaAPI,
  saveFoldersToAPI,
  updateImageViaAPI,
  updateLocalImage,
  uploadImagesToAPI,
} from '../utils/api.ts'
import { ImageEditorModal } from './image-manager/ImageEditorModal.tsx'
import { ImageFolderTree } from './image-manager/ImageFolderTree.tsx'
import { ImageGrid } from './image-manager/ImageGrid.tsx'
import { ImageList } from './image-manager/ImageList.tsx'
import { ImageToolbar } from './image-manager/ImageToolbar.tsx'
import { UploadZone } from './image-manager/UploadZone.tsx'
import { downloadImage, imageUrl, matchesSearch, openLightboxAdapter } from './image-manager/helpers.ts'
import type { ImageManagerIslandProps, ViewMode } from './image-manager/types.ts'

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
  const contextMenu = useMemo(() => createContextMenu(), [])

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

  async function createFolder(parentId: string | null = null): Promise<void> {
    const name = window.prompt(parentId ? 'New sub-folder name:' : 'New folder name:')
    if (!name?.trim()) return
    addLocalFolder({ id: crypto.randomUUID(), name: name.trim(), parentId, createdAt: new Date().toISOString() })
    await saveFoldersToAPI(getCachedFolders())
    showToast(`Folder "${name.trim()}" created`, 'success')
    refresh()
  }

  async function renameFolder(folderId: string): Promise<void> {
    const folder = getCachedFolders().find(item => item.id === folderId)
    if (!folder) return
    const newName = window.prompt(`Rename "${folder.name}" to:`, folder.name)
    if (!newName?.trim() || newName.trim() === folder.name) return

    const oldName = folder.name
    const trimmed = newName.trim()
    await renameFolderViaAPI(folderId, { name: trimmed })

    const nextFolders = getCachedFolders().map(item => item.id === folderId ? { ...item, name: trimmed } : item)
    const cachedImages = getCachedImages()
    for (const image of cachedImages) {
      const imageFolders = image.folders || []
      const index = imageFolders.indexOf(oldName)
      if (index >= 0) {
        const nextImageFolders = [...imageFolders]
        nextImageFolders[index] = trimmed
        image.folders = nextImageFolders
      }
    }

    await saveFoldersToAPI(nextFolders)
    setCurrentFolder(value => value === oldName ? trimmed : value)
    showToast(`Renamed to "${trimmed}"`, 'success')
    refresh()
  }

  async function deleteFolder(folderId: string): Promise<void> {
    const folder = getCachedFolders().find(item => item.id === folderId)
    if (!folder) return
    if (!window.confirm(`Delete "${folder.name}" and its sub-folders? Images will be kept.`)) return
    removeLocalFolder(folderId)
    await saveFoldersToAPI(getCachedFolders())
    setCurrentFolder(value => value === folder.name ? '' : value)
    showToast(`"${folder.name}" deleted`, 'success')
    refresh()
  }

  function showFolderContextMenu(x: number, y: number, folderId: string): void {
    const folder = getCachedFolders().find(item => item.id === folderId)
    if (!folder) return
    const items: MenuItem[] = [
      { label: `New sub-folder in "${folder.name}"`, icon: 'fa-folder-plus', action: () => void createFolder(folderId) },
      { label: 'Rename', icon: 'fa-pen-to-square', action: () => void renameFolder(folderId) },
      { type: 'divider' },
      { label: 'Delete Folder', icon: 'fa-trash', danger: true, action: () => void deleteFolder(folderId) },
    ]
    contextMenu.show(x, y, items)
  }

  function promptMoveFolder(ids: string[], anchorX?: number, anchorY?: number): void {
    const menu = createContextMenu()
    const options = [{ name: 'Root (no folder)', value: '' }, ...getCachedFolders().map(folder => ({ name: folder.name, value: folder.name }))]
    const fallbackRect = document.getElementById('im-batch-move')?.getBoundingClientRect() || document.getElementById('im-grid-container')?.getBoundingClientRect()
    const x = anchorX !== undefined ? anchorX + 190 : fallbackRect?.left ?? 0
    const y = anchorY !== undefined ? anchorY : (fallbackRect?.bottom ?? 0) + 4
    const items: MenuItem[] = options.map(option => ({
      label: option.name,
      icon: option.value ? 'fa-folder' : 'fa-house',
      action: () => {
        moveImagesToFolder(ids, option.value)
        setSelectedIds(new Set())
        showToast(`Moved ${ids.length} image(s) to "${option.name}"`, 'success')
        refresh()
      },
    }))
    menu.show(x, y, items)
  }

  function showImageContextMenu(x: number, y: number, id: string): void {
    const image = getCachedImages().find(item => item.id === id)
    if (!image) return
    const scopedImages = currentFolder
      ? getCachedImages().filter(item => (item.folders || []).includes(currentFolder))
      : getCachedImages()
    const items: MenuItem[] = [
      { label: 'Preview', icon: 'fa-magnifying-glass', action: () => openLightboxAdapter(image, scopedImages) },
      { label: 'Edit Info', icon: 'fa-pen-to-square', action: () => setEditingImageId(id) },
      {
        label: 'Copy URL',
        icon: 'fa-copy',
        action: () => {
          navigator.clipboard?.writeText(imageUrl(image)).then(() => showToast('URL copied', 'success')).catch(() => {})
        },
      },
      { type: 'divider' },
      { label: 'Add to Folder', icon: 'fa-folder-plus', keepOpen: true, action: () => promptMoveFolder([id], x, y) },
      ...((image.folders || []).map(folderName => ({
        label: `Remove from "${folderName}"`,
        icon: 'fa-folder-minus',
        action: async () => {
          await removeImageFromFolder(id, folderName)
          showToast(`Removed from "${folderName}"`, 'success')
          refresh()
        },
      })) as MenuItem[]),
      { type: 'divider' },
      { label: 'Download', icon: 'fa-download', action: () => downloadImage(image) },
      { type: 'divider' },
      {
        label: 'Delete',
        icon: 'fa-trash',
        danger: true,
        action: () => {
          if (!window.confirm(`Delete "${image.filename}"?`)) return
          removeLocalImage(id)
          void deleteImageViaAPI(id)
          setSelectedIds(value => {
            const next = new Set(value)
            next.delete(id)
            return next
          })
          showToast('Image deleted', 'success')
          refresh()
        },
      },
    ]
    contextMenu.show(x, y, items)
  }

  function batchDelete(): void {
    if (selectedIds.size === 0) return
    if (!window.confirm(`Delete ${selectedIds.size} image(s)?`)) return
    const count = selectedIds.size
    for (const id of selectedIds) {
      removeLocalImage(id)
      void deleteImageViaAPI(id)
    }
    setSelectedIds(new Set())
    showToast(`Deleted ${count} image(s)`, 'success')
    refresh()
  }

  function batchMove(): void {
    if (selectedIds.size === 0) return
    promptMoveFolder(Array.from(selectedIds))
  }

  function batchRemoveFolder(): void {
    if (selectedIds.size === 0) return
    const availableFolders = getCachedFolders()
    if (availableFolders.length === 0) {
      showToast('No folders exist', 'error')
      return
    }
    const menu = createContextMenu()
    const rect = document.getElementById('im-batch-rmfolder')?.getBoundingClientRect()
    const count = selectedIds.size
    const items: MenuItem[] = availableFolders.map(folder => ({
      label: folder.name,
      icon: 'fa-folder-minus',
      action: async () => {
        for (const id of selectedIds) await removeImageFromFolder(id, folder.name)
        setSelectedIds(new Set())
        showToast(`Removed ${count} image(s) from "${folder.name}"`, 'success')
        refresh()
      },
    }))
    menu.show(rect?.left ?? 0, (rect?.bottom ?? 0) + 4, items)
  }

  function batchTag(): void {
    if (selectedIds.size === 0) return
    const tag = window.prompt('Add tag to selected images:')
    if (!tag?.trim()) return
    const cleanTag = tag.trim()
    const ids = Array.from(selectedIds)
    for (const id of ids) {
      const image = getCachedImages().find(item => item.id === id)
      if (!image) continue
      const tags = image.tags || []
      if (tags.includes(cleanTag)) continue
      const nextTags = [...tags, cleanTag]
      updateLocalImage(id, { tags: nextTags })
      void updateImageViaAPI(id, { tags: nextTags })
    }
    showToast(`Tagged ${ids.length} image(s) with "#${cleanTag}"`, 'success')
    refresh()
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

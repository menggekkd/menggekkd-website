import { Fragment, useMemo, useRef, useState, type ReactElement } from 'react'
import { openLightbox } from '../../components/Lightbox.ts'
import type { Artwork } from '../../data/artworks.ts'
import { getLang, getLocalized, type LocalizedString } from '../../data/i18n.ts'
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
  type ImageFolder,
  type ImageRecord,
} from '../utils/api.ts'

type ViewMode = 'grid' | 'list'

interface ImageManagerIslandProps {
  ready?: boolean
}

function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const base = 1024
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.floor(Math.log(bytes) / Math.log(base))
  return `${parseFloat((bytes / Math.pow(base, index)).toFixed(1))} ${units[index]}`
}

function formatAspect(image: ImageRecord): string {
  const ratio = image.aspectRatio || (image.width && image.height ? image.width / image.height : 0)
  return ratio ? `${ratio.toFixed(2)}:1` : '?:1'
}

function imageUrl(image: ImageRecord): string {
  return image.webpUrl || image.url
}

function matchesSearch(image: ImageRecord, query: string): boolean {
  if (!query) return true
  const alt = getLocalized(image.alt || '')
  const description = getLocalized(image.description || '')
  return (
    image.filename.toLowerCase().includes(query) ||
    alt.toLowerCase().includes(query) ||
    description.toLowerCase().includes(query) ||
    (image.tags || []).some(tag => tag.toLowerCase().includes(query)) ||
    (image.folders || []).join(' ').toLowerCase().includes(query)
  )
}

function toArtwork(image: ImageRecord): Artwork {
  return {
    id: image.id,
    url: imageUrl(image),
    thumbnail: imageUrl(image),
    title: { en: image.filename, zh: image.filename },
    description: {
      en: getLocalized(image.alt || '') || getLocalized(image.description || '') || '',
      zh: (typeof image.alt !== 'string' ? image.alt?.zh : '') || (typeof image.description !== 'string' ? image.description?.zh : '') || getLocalized(image.alt || '') || '',
    },
    date: image.uploadedAt,
    category: 'illustrations',
    aspectRatio: image.aspectRatio || (image.width && image.height ? image.width / image.height : 1),
    featured: false,
    tags: image.tags,
  }
}

function openLightboxAdapter(image: ImageRecord, images: ImageRecord[]): void {
  openLightbox(image.id, images.map(toArtwork))
}

function downloadImage(image: ImageRecord): void {
  const anchor = document.createElement('a')
  anchor.href = imageUrl(image)
  anchor.download = image.filename
  anchor.click()
}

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
        <aside className="admin-im-sidebar" id="im-sidebar">
          <div className="admin-im-sidebar-header">
            <h4><i className="fa-solid fa-folder-tree" /> Folders</h4>
            <button className="admin-btn-icon" id="im-folder-add" title="New Folder" type="button" onClick={() => void createFolder(null)}>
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
              onInput={event => setFolderSearchQuery(event.currentTarget.value.toLowerCase())}
            />
          </div>
          <ul className="admin-im-folder-tree" id="im-folder-tree">
            <li className={`admin-im-folder-item ${currentFolder === '' ? 'active' : ''}`} data-folder="" onClick={() => selectFolder('')}>
              <span><i className="fa-solid fa-images" /><span>All Images</span><span className="admin-im-folder-count">{images.length}</span></span>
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
        <main className="admin-im-main">
          <div className="admin-card" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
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
                    onInput={event => setSearchQuery(event.currentTarget.value)}
                  />
                  {searchQuery ? (
                    <button className="admin-search-clear" id="im-search-clear" type="button" onClick={() => setSearchQuery('')}>
                      <i className="fa-solid fa-xmark" />
                    </button>
                  ) : null}
                </div>
                <div className="admin-toolbar" style={{ gap: 8 }} id="im-actions">
                  <span id="im-count" style={{ fontSize: '0.82rem', color: 'var(--a-text-2)' }}>{visibleImages.length} images</span>
                  <button className={`admin-btn-icon${viewMode === 'grid' ? ' active' : ''}`} id="im-view-grid" title="Grid view" type="button" onClick={() => setViewMode('grid')}>
                    <i className="fa-solid fa-table-cells" />
                  </button>
                  <button className={`admin-btn-icon${viewMode === 'list' ? ' active' : ''}`} id="im-view-list" title="List view" type="button" onClick={() => setViewMode('list')}>
                    <i className="fa-solid fa-list" />
                  </button>
                  <button className="admin-btn admin-btn-primary admin-btn-sm" id="im-upload-btn" type="button" onClick={() => fileInputRef.current?.click()}>
                    <i className="fa-solid fa-upload" /> Upload
                  </button>
                </div>
              </div>
            </div>
            <div className="admin-im-batch" id="im-batch" style={{ display: selectedIds.size > 0 ? 'flex' : 'none' }}>
              <span id="im-batch-count">{selectedIds.size} selected</span>
              <button className="admin-btn admin-btn-sm" id="im-batch-move" type="button" onClick={batchMove}><i className="fa-solid fa-folder-plus" /> Add to Folder</button>
              <button className="admin-btn admin-btn-sm" id="im-batch-rmfolder" type="button" onClick={batchRemoveFolder}><i className="fa-solid fa-folder-minus" /> Remove from Folder</button>
              <button className="admin-btn admin-btn-sm" id="im-batch-tag" type="button" onClick={batchTag}><i className="fa-solid fa-tags" /> Tag</button>
              <button className="admin-btn admin-btn-sm" id="im-batch-selectall" type="button" onClick={() => toggleAll(visibleImages.map(image => image.id))}><i className="fa-solid fa-check-double" /> Select All</button>
              <button className="admin-btn admin-btn-sm admin-btn-danger" id="im-batch-del" type="button" onClick={batchDelete}><i className="fa-solid fa-trash" /> Delete</button>
            </div>
            <div
              className={`admin-upload-zone${isUploading ? ' uploading' : ''}`}
              id="im-zone"
              style={{ display: images.length === 0 ? '' : 'none' }}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={event => {
                event.preventDefault()
                event.currentTarget.classList.add('drag-over')
              }}
              onDragLeave={event => event.currentTarget.classList.remove('drag-over')}
              onDrop={event => {
                event.preventDefault()
                event.currentTarget.classList.remove('drag-over')
                void uploadFiles(event.dataTransfer.files)
              }}
            >
              <i className="fa-solid fa-cloud-arrow-up" />
              <p>{ready ? 'Drop images here or click to upload' : 'Loading images...'}</p>
              <p className="upload-hint">JPG, PNG, WebP, GIF - Max 10MB - Auto WebP</p>
              <input
                type="file"
                id="im-input"
                multiple
                accept="image/*"
                style={{ display: 'none' }}
                ref={fileInputRef}
                onClick={event => event.stopPropagation()}
                onChange={event => {
                  void uploadFiles(event.currentTarget.files)
                  event.currentTarget.value = ''
                }}
              />
            </div>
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
          selectFolder(folder.name)
        }}
        onContextMenu={event => {
          event.preventDefault()
          showFolderContextMenu(event.clientX, event.clientY, folder.id)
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
}

interface ImageGridProps {
  images: ImageRecord[]
  selectedIds: Set<string>
  onToggle: (id: string) => void
  onOpen: (image: ImageRecord) => void
  onContextMenu: (x: number, y: number, id: string) => void
}

function ImageGrid({ images, selectedIds, onToggle, onOpen, onContextMenu }: ImageGridProps): ReactElement {
  return (
    <div className="admin-image-grid">
      {images.map(image => (
        <div
          className={`admin-image-card ${selectedIds.has(image.id) ? 'selected' : ''}`}
          data-id={image.id}
          key={image.id}
          onClick={event => {
            if ((event.target as HTMLElement).closest('.admin-image-card-check')) {
              onToggle(image.id)
              return
            }
            if (selectedIds.size > 0) onToggle(image.id)
            else onOpen(image)
          }}
          onDoubleClick={event => {
            event.preventDefault()
            onOpen(image)
          }}
          onContextMenu={event => {
            event.preventDefault()
            onContextMenu(event.clientX, event.clientY, image.id)
          }}
        >
          <div className="admin-image-card-check"><i className="fa-solid fa-circle-check" /></div>
          <div className="admin-image-card-img-wrap">
            <img src={imageUrl(image)} alt={getLocalized(image.alt || '') || image.filename} loading="lazy" />
          </div>
          <div className="img-info">
            <div className="img-name" title={image.filename}>{image.filename}</div>
            {(image.folders || []).length > 0 ? (
              <div className="img-folders">
                {(image.folders || []).slice(0, 3).map(folder => (
                  <span className="admin-im-folder-badge" title={folder} key={folder}>{folder.length > 10 ? `${folder.slice(0, 10)}...` : folder}</span>
                ))}
                {(image.folders || []).length > 3 ? <span className="admin-im-folder-badge">+{(image.folders || []).length - 3}</span> : null}
              </div>
            ) : null}
            <div className="img-meta">
              <span>{formatSize(image.webpSize || image.size)}</span>
              <span>{formatAspect(image)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

interface ImageListProps extends ImageGridProps {
  onToggleAll: (ids: string[]) => void
}

function ImageList({ images, selectedIds, onToggle, onToggleAll, onOpen, onContextMenu }: ImageListProps): ReactElement {
  const allSelected = images.length > 0 && images.every(image => selectedIds.has(image.id))
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th style={{ width: 40, textAlign: 'center' }}>
              <div className={`admin-table-check ${allSelected ? 'checked' : ''}`} id="im-select-all" onClick={event => {
                event.stopPropagation()
                onToggleAll(images.map(image => image.id))
              }}>
                <i className="fa-solid fa-circle-check" />
              </div>
            </th>
            <th>Preview</th>
            <th>Name</th>
            <th>Dimensions</th>
            <th>Size</th>
            <th>Date</th>
            <th>Folders</th>
          </tr>
        </thead>
        <tbody>
          {images.map(image => (
            <tr
              className={selectedIds.has(image.id) ? 'selected' : ''}
              data-id={image.id}
              key={image.id}
              onClick={event => {
                if ((event.target as HTMLElement).closest('.admin-table-check')) return
                if (selectedIds.size > 0) onToggle(image.id)
                else onOpen(image)
              }}
              onDoubleClick={event => {
                event.preventDefault()
                onOpen(image)
              }}
              onContextMenu={event => {
                event.preventDefault()
                onContextMenu(event.clientX, event.clientY, image.id)
              }}
            >
              <td style={{ textAlign: 'center' }}>
                <div className={`admin-table-check ${selectedIds.has(image.id) ? 'checked' : ''}`} data-id={image.id} onClick={event => {
                  event.stopPropagation()
                  onToggle(image.id)
                }}>
                  <i className="fa-solid fa-circle-check" />
                </div>
              </td>
              <td><img src={imageUrl(image)} alt="" className="admin-im-table-thumb" loading="lazy" /></td>
              <td title={image.filename}>{image.filename}</td>
              <td className="col-mono">{image.width || '?'}x{image.height || '?'}</td>
              <td className="col-mono">{formatSize(image.webpSize || image.size)}</td>
              <td className="col-mono">{new Date(image.uploadedAt).toLocaleDateString()}</td>
              <td>{(image.folders || []).map(folder => <span className="admin-im-folder-badge" key={folder}>{folder}</span>)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface ImageEditorModalProps {
  image: ImageRecord
  folders: ImageFolder[]
  onClose: () => void
  onSaved: () => void
}

function ImageEditorModal({ image, folders, onClose, onSaved }: ImageEditorModalProps): ReactElement {
  const lang = getLang()
  const [activeLang, setActiveLang] = useState<'en' | 'zh'>('en')
  const nameRef = useRef<HTMLInputElement>(null)
  const altEnRef = useRef<HTMLInputElement>(null)
  const altZhRef = useRef<HTMLInputElement>(null)
  const descEnRef = useRef<HTMLTextAreaElement>(null)
  const descZhRef = useRef<HTMLTextAreaElement>(null)
  const tagsRef = useRef<HTMLInputElement>(null)
  const folderRef = useRef<HTMLSelectElement>(null)
  const dateRef = useRef<HTMLInputElement>(null)
  const dateValue = image.uploadedAt ? new Date(image.uploadedAt).toISOString().slice(0, 16) : ''
  const aspectRatio = image.aspectRatio || (image.width && image.height ? image.width / image.height : 0)
  const altEn = typeof image.alt === 'string' ? image.alt : image.alt?.en ?? ''
  const altZh = typeof image.alt === 'string' ? '' : image.alt?.zh ?? ''
  const descEn = typeof image.description === 'string' ? image.description : image.description?.en ?? ''
  const descZh = typeof image.description === 'string' ? '' : image.description?.zh ?? ''

  function saveImage(): void {
    const filename = nameRef.current?.value.trim() || ''
    const altEnValue = altEnRef.current?.value.trim() || ''
    const altZhValue = altZhRef.current?.value.trim() || ''
    const descEnValue = descEnRef.current?.value.trim() || ''
    const descZhValue = descZhRef.current?.value.trim() || ''
    const tags = (tagsRef.current?.value || '').split(',').map(tag => tag.trim()).filter(Boolean)
    const folder = folderRef.current?.value || ''
    const uploadedAt = dateRef.current?.value ? new Date(dateRef.current.value).toISOString() : undefined
    const alt: LocalizedString | undefined = (altEnValue || altZhValue) ? { en: altEnValue, zh: altZhValue } : undefined
    const description: LocalizedString | undefined = (descEnValue || descZhValue) ? { en: descEnValue, zh: descZhValue } : undefined
    const patch: Partial<ImageRecord> = {
      filename: filename || undefined,
      alt,
      description,
      tags: tags.length ? tags : undefined,
      folders: folder ? [folder] : [],
      uploadedAt,
    }

    updateLocalImage(image.id, patch)
    void updateImageViaAPI(image.id, patch)
    showToast(lang === 'zh' ? '图片信息已更新' : 'Image info updated', 'success')
    onSaved()
  }

  return (
    <div className="admin-modal-overlay" id="im-modal-overlay" onClick={event => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <div className="admin-modal admin-modal-wide">
        <div className="admin-modal-header">
          <h3><i className="fa-solid fa-pen-to-square" /> {lang === 'zh' ? '编辑图片' : 'Edit Image'}</h3>
          <button className="admin-modal-close" id="im-modal-close" type="button" onClick={onClose}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        <div className="admin-modal-body">
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            <div style={{ flexShrink: 0, textAlign: 'center' }}>
              <img
                src={imageUrl(image)}
                alt=""
                id="im-edit-preview"
                style={{ width: 160, height: 160, objectFit: 'cover', borderRadius: 'var(--a-radius)', cursor: 'pointer' }}
                title={lang === 'zh' ? '点击预览' : 'Click to preview'}
                onClick={() => openLightboxAdapter(image, [image])}
              />
              <div style={{ fontSize: '0.72rem', color: 'var(--a-text-2)', marginTop: 6, fontFamily: 'var(--font-mono, monospace)' }}>
                {image.width || '?'}x{image.height || '?'} - {aspectRatio ? aspectRatio.toFixed(2) : '?'}:1 - {formatSize(image.webpSize || image.size)}
              </div>
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="admin-input-group">
                <label htmlFor="im-edit-name">{lang === 'zh' ? '文件名' : 'Filename'}</label>
                <input className="admin-input" id="im-edit-name" defaultValue={image.filename} ref={nameRef} />
              </div>
              <div style={{ display: 'flex', gap: 4, marginBottom: 2 }}>
                <button className={`admin-btn admin-btn-sm admin-btn-secondary im-lang-tab ${activeLang === 'en' ? 'active' : ''}`} data-lang="en" type="button" onClick={() => setActiveLang('en')}>EN</button>
                <button className={`admin-btn admin-btn-sm admin-btn-secondary im-lang-tab ${activeLang === 'zh' ? 'active' : ''}`} data-lang="zh" type="button" onClick={() => setActiveLang('zh')}>中文</button>
              </div>
              <div className="im-lang-panel" data-lang="en" style={{ display: activeLang === 'en' ? '' : 'none' }}>
                <div className="admin-input-group">
                  <label htmlFor="im-edit-alt-en">Alt / Caption (EN)</label>
                  <input className="admin-input" id="im-edit-alt-en" defaultValue={altEn} placeholder="Descriptive alt text..." ref={altEnRef} />
                </div>
                <div className="admin-input-group">
                  <label htmlFor="im-edit-desc-en">Description (EN)</label>
                  <textarea className="admin-input" id="im-edit-desc-en" rows={2} defaultValue={descEn} placeholder="Additional notes..." ref={descEnRef} />
                </div>
              </div>
              <div className="im-lang-panel" data-lang="zh" style={{ display: activeLang === 'zh' ? '' : 'none' }}>
                <div className="admin-input-group">
                  <label htmlFor="im-edit-alt-zh">Alt / 说明 (中文)</label>
                  <input className="admin-input" id="im-edit-alt-zh" defaultValue={altZh} placeholder="图片替代文本..." ref={altZhRef} />
                </div>
                <div className="admin-input-group">
                  <label htmlFor="im-edit-desc-zh">描述 (中文)</label>
                  <textarea className="admin-input" id="im-edit-desc-zh" rows={2} defaultValue={descZh} placeholder="附加备注..." ref={descZhRef} />
                </div>
              </div>
            </div>
          </div>
          <div className="admin-input-group">
            <label htmlFor="im-edit-tags">Tags ({lang === 'zh' ? '逗号分隔' : 'comma-separated'})</label>
            <input className="admin-input" id="im-edit-tags" defaultValue={(image.tags || []).join(', ')} placeholder="tag1, tag2, ..." ref={tagsRef} />
          </div>
          <div className="admin-modal-grid">
            <div className="admin-input-group">
              <label htmlFor="im-edit-folder">{lang === 'zh' ? '文件夹' : 'Folder'}</label>
              <select className="admin-input" id="im-edit-folder" defaultValue={(image.folders || [])[0] || ''} ref={folderRef}>
                <option value="">{lang === 'zh' ? '根目录' : 'Root'}</option>
                {folders.map(folder => <option value={folder.name} key={folder.id}>{folder.name}</option>)}
              </select>
            </div>
            <div className="admin-input-group">
              <label htmlFor="im-edit-date">{lang === 'zh' ? '上传日期' : 'Upload Date'}</label>
              <input type="datetime-local" className="admin-input" id="im-edit-date" defaultValue={dateValue} ref={dateRef} />
            </div>
            <div className="admin-input-group">
              <label>ID</label>
              <input className="admin-input" value={image.id} readOnly style={{ opacity: 0.55 }} />
            </div>
            <div className="admin-input-group">
              <label>{lang === 'zh' ? '原始大小' : 'Original Size'}</label>
              <input className="admin-input" value={`${formatSize(image.size)} (WebP: ${formatSize(image.webpSize || image.size)})`} readOnly style={{ opacity: 0.55 }} />
            </div>
          </div>
        </div>
        <div className="admin-modal-actions">
          <button className="admin-btn admin-btn-secondary" id="im-modal-cancel" type="button" onClick={onClose}>{lang === 'zh' ? '取消' : 'Cancel'}</button>
          <button className="admin-btn admin-btn-primary" id="im-modal-save" type="button" onClick={saveImage}>
            <i className="fa-solid fa-floppy-disk" /> {lang === 'zh' ? '保存' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}

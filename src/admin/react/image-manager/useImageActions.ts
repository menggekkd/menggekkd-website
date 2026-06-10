import { useMemo, type Dispatch, type SetStateAction } from 'react'
import { showToast } from '../../components/Toast.ts'
import { createContextMenu, type MenuItem } from '../../components/ContextMenu.ts'
import {
  deleteImageViaAPI,
  getCachedFolders,
  getCachedImages,
  moveImagesToFolder,
  removeImageFromFolder,
  removeLocalImage,
  updateImageViaAPI,
  updateLocalImage,
} from '../../utils/api.ts'
import { downloadImage, imageUrl, openLightboxAdapter } from './helpers.ts'

interface UseImageActionsOptions {
  currentFolder: string
  selectedIds: Set<string>
  refresh: () => void
  setEditingImageId: Dispatch<SetStateAction<string | null>>
  setSelectedIds: Dispatch<SetStateAction<Set<string>>>
}

interface ImageActions {
  batchDelete: () => void
  batchMove: () => void
  batchRemoveFolder: () => void
  batchTag: () => void
  showImageContextMenu: (x: number, y: number, id: string) => void
}

export function useImageActions({
  currentFolder,
  selectedIds,
  refresh,
  setEditingImageId,
  setSelectedIds,
}: UseImageActionsOptions): ImageActions {
  const contextMenu = useMemo(() => createContextMenu(), [])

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

  return { batchDelete, batchMove, batchRemoveFolder, batchTag, showImageContextMenu }
}

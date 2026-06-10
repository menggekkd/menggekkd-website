import { useMemo, type Dispatch, type SetStateAction } from 'react'
import { showToast } from '../../components/Toast.ts'
import { createContextMenu, type MenuItem } from '../../components/ContextMenu.ts'
import {
  addLocalFolder,
  getCachedFolders,
  getCachedImages,
  removeLocalFolder,
  renameFolderViaAPI,
  saveFoldersToAPI,
} from '../../utils/api.ts'

interface UseFolderActionsOptions {
  refresh: () => void
  setCurrentFolder: Dispatch<SetStateAction<string>>
}

interface FolderActions {
  createFolder: (parentId?: string | null) => Promise<void>
  showFolderContextMenu: (x: number, y: number, folderId: string) => void
}

export function useFolderActions({ refresh, setCurrentFolder }: UseFolderActionsOptions): FolderActions {
  const contextMenu = useMemo(() => createContextMenu(), [])

  function hasFolderName(name: string, exceptId?: string): boolean {
    const normalized = name.trim().toLowerCase()
    return getCachedFolders().some(folder => folder.id !== exceptId && folder.name.trim().toLowerCase() === normalized)
  }

  async function createFolder(parentId: string | null = null): Promise<void> {
    const name = window.prompt(parentId ? 'New sub-folder name:' : 'New folder name:')
    if (!name?.trim()) return
    const trimmed = name.trim()
    if (hasFolderName(trimmed)) {
      showToast(`Folder "${trimmed}" already exists`, 'error')
      return
    }
    addLocalFolder({ id: crypto.randomUUID(), name: trimmed, parentId, createdAt: new Date().toISOString() })
    await saveFoldersToAPI(getCachedFolders())
    showToast(`Folder "${trimmed}" created`, 'success')
    refresh()
  }

  async function renameFolder(folderId: string): Promise<void> {
    const folder = getCachedFolders().find(item => item.id === folderId)
    if (!folder) return
    const newName = window.prompt(`Rename "${folder.name}" to:`, folder.name)
    if (!newName?.trim() || newName.trim() === folder.name) return

    const oldName = folder.name
    const trimmed = newName.trim()
    if (hasFolderName(trimmed, folderId)) {
      showToast(`Folder "${trimmed}" already exists`, 'error')
      return
    }

    const renamed = await renameFolderViaAPI(folderId, { name: trimmed })
    if (!renamed) {
      showToast('Rename failed', 'error')
      return
    }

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

  return { createFolder, showFolderContextMenu }
}

import {
  parseImageFolderList,
  parseImageRecordList,
  type ImageFolder,
  type ImageRecord,
} from '../../../shared/contracts/index.ts'
import {
  cacheAddImages,
  cacheRemoveFoldersFromImages,
  cacheRemoveImage,
  cacheUpdateImage,
  setFolderCache,
} from './cache.ts'

export const LS_IMAGES_KEY = 'admin_local_images'
export const LS_FOLDERS_KEY = 'admin_local_folders'

export function saveLocalImages(images: ImageRecord[]): void {
  localStorage.setItem(LS_IMAGES_KEY, JSON.stringify(images))
}

export function saveLocalFolders(folders: ImageFolder[]): void {
  localStorage.setItem(LS_FOLDERS_KEY, JSON.stringify(folders))
}

export function getLocalImages(): ImageRecord[] {
  try {
    return parseImageRecordList(JSON.parse(localStorage.getItem(LS_IMAGES_KEY) || '[]'))
  } catch {
    return []
  }
}

export function addLocalImages(records: ImageRecord[]): void {
  const existing = getLocalImages()
  saveLocalImages([...records, ...existing])
  cacheAddImages(records)
}

export function removeLocalImage(id: string): void {
  const filtered = getLocalImages().filter(i => i.id !== id)
  saveLocalImages(filtered)
  cacheRemoveImage(id)
}

export function updateLocalImage(id: string, patch: Partial<ImageRecord>): void {
  const images = getLocalImages()
  const idx = images.findIndex(i => i.id === id)
  if (idx < 0) return
  images[idx] = { ...images[idx], ...patch }
  saveLocalImages(images)
  cacheUpdateImage(id, patch)
}

export function getLocalFolders(): ImageFolder[] {
  try {
    return parseImageFolderList(JSON.parse(localStorage.getItem(LS_FOLDERS_KEY) || '[]'))
  } catch {
    return []
  }
}

export function addLocalFolder(folder: ImageFolder): void {
  const folders = getLocalFolders()
  folders.push(folder)
  saveLocalFolders(folders)
  setFolderCache([...folders])
}

export function removeLocalFolder(id: string): void {
  const folders = getLocalFolders()
  const toRemove = new Set<string>()
  const collect = (parentId: string) => {
    toRemove.add(parentId)
    folders.filter(f => f.parentId === parentId).forEach(f => collect(f.id))
  }
  collect(id)
  const remaining = folders.filter(f => !toRemove.has(f.id))
  saveLocalFolders(remaining)
  setFolderCache(remaining)

  const images = getLocalImages()
  const folderNames = new Set(folders.filter(f => toRemove.has(f.id)).map(f => f.name))
  let changed = false
  for (const img of images) {
    const folders = img.folders || []
    const filtered = folders.filter(name => !folderNames.has(name))
    if (filtered.length !== folders.length) {
      img.folders = filtered
      changed = true
    }
  }
  if (changed) saveLocalImages(images)
  if (changed) cacheRemoveFoldersFromImages(folderNames)
}

export function getFolderPathMap(): Map<string, ImageFolder> {
  const map = new Map<string, ImageFolder>()
  for (const folder of getLocalFolders()) map.set(folder.name, folder)
  return map
}

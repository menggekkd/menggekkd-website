import type { ImageFolder, ImageRecord } from '../../../shared/contracts/index.ts'

let imageCache: ImageRecord[] | null = null
let folderCache: ImageFolder[] | null = null

export function setImageCache(images: ImageRecord[]): void {
  imageCache = images
}

export function setFolderCache(folders: ImageFolder[]): void {
  folderCache = folders
}

export function ensureImageCache(loadFallback?: () => ImageRecord[]): ImageRecord[] {
  if (!imageCache && loadFallback) imageCache = loadFallback()
  return imageCache || []
}

export function ensureFolderCache(loadFallback?: () => ImageFolder[]): ImageFolder[] {
  if (!folderCache && loadFallback) folderCache = loadFallback()
  return folderCache || []
}

export function hasImageCache(): boolean {
  return Boolean(imageCache)
}

export function hasFolderCache(): boolean {
  return Boolean(folderCache)
}

export function cacheAddImages(images: ImageRecord[]): void {
  if (imageCache) imageCache = [...images, ...imageCache]
}

export function cacheRemoveImage(id: string): void {
  if (imageCache) imageCache = imageCache.filter(i => i.id !== id)
}

export function cacheUpdateImage(id: string, patch: Partial<ImageRecord>): void {
  if (!imageCache) return
  const idx = imageCache.findIndex(i => i.id === id)
  if (idx >= 0) imageCache[idx] = { ...imageCache[idx], ...patch }
}

export function cacheUpdateImageFolders(id: string, folders: string[]): void {
  const img = imageCache?.find(i => i.id === id)
  if (img) img.folders = folders
}

export function cacheAddFolderToImages(ids: string[], folder: string): void {
  if (!imageCache) return
  for (const img of imageCache) {
    if (!ids.includes(img.id)) continue
    const folders = img.folders || []
    if (!folders.includes(folder)) img.folders = [...folders, folder]
  }
}

export function cachePatchFolder(id: string, patch: Partial<Pick<ImageFolder, 'name' | 'parentId'>>): void {
  const folder = folderCache?.find(item => item.id === id)
  if (!folder) return
  if (patch.name) folder.name = patch.name
  if (patch.parentId !== undefined) folder.parentId = patch.parentId
}

export function cacheRemoveFoldersFromImages(folderNames: Set<string>): void {
  if (!imageCache) return
  for (const img of imageCache) {
    const folders = img.folders || []
    img.folders = folders.filter(name => !folderNames.has(name))
  }
}

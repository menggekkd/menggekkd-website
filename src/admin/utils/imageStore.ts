import type { ImageFolder, ImageRecord } from '../../shared/contracts/index.ts'
import { ensureFolderCache, ensureImageCache } from './image-store/cache.ts'
import { getLocalFolders, getLocalImages } from './image-store/localStore.ts'

export {
  deleteImageViaAPI,
  fetchFoldersFromAPI,
  fetchImagesFromAPI,
  initImageStore,
  renameFolderViaAPI,
  saveFoldersToAPI,
  updateImageViaAPI,
  uploadImagesToAPI,
} from './image-store/apiRequests.ts'
export {
  addImageToFolder,
  moveImagesToFolder,
  removeImageFromFolder,
} from './image-store/folderMembership.ts'
export {
  addLocalFolder,
  addLocalImages,
  getFolderPathMap,
  getLocalFolders,
  getLocalImages,
  removeLocalFolder,
  removeLocalImage,
  updateLocalImage,
} from './image-store/localStore.ts'

export function getCachedImages(): ImageRecord[] {
  return ensureImageCache(getLocalImages)
}

export function getCachedFolders(): ImageFolder[] {
  return ensureFolderCache(getLocalFolders)
}

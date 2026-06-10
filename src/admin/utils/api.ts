/**
 * Admin API compatibility barrel.
 *
 * Domain implementations live in smaller modules beside this file. Existing
 * admin imports continue to use ../utils/api.ts while the implementation stays
 * split by responsibility.
 */

export type {
  AdminStats,
  AssetRecord,
  ContentRecord,
  ImageFolder,
  ImageRecord,
} from '../../shared/contracts/index.ts'

export { ApiError } from '../../shared/api/httpClient.ts'
export {
  enableLocalDevAuth,
  isAuthenticated,
  isLocalDevAuthAllowed,
  login,
  logout,
} from './authApi.ts'
export {
  deleteAsset,
  deleteContent,
  deleteImage,
  getContent,
  getImageUrl,
  getStats,
  listAssets,
  listContent,
  listImages,
  saveAsset,
  saveContent,
  uploadImages,
} from './resourceApi.ts'
export {
  deleteLocalAsset,
  deleteLocalContent,
  getLocalAssets,
  getLocalContent,
  saveLocalAsset,
  saveLocalContent,
} from './localStore.ts'
export {
  addImageToFolder,
  addLocalFolder,
  addLocalImages,
  deleteImageViaAPI,
  fetchFoldersFromAPI,
  fetchImagesFromAPI,
  getCachedFolders,
  getCachedImages,
  getFolderPathMap,
  getLocalFolders,
  getLocalImages,
  initImageStore,
  moveImagesToFolder,
  removeImageFromFolder,
  removeLocalFolder,
  removeLocalImage,
  renameFolderViaAPI,
  saveFoldersToAPI,
  updateImageViaAPI,
  updateLocalImage,
  uploadImagesToAPI,
} from './imageStore.ts'

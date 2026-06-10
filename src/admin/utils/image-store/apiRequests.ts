import { API_BASE, AUTH_TOKEN_KEY } from '../../../shared/api/config.ts'
import {
  countedOkResponseSchema,
  imageFolderPatchSchema,
  okResponseSchema,
  parseImageFolderList,
  parseImagePatch,
  parseImageRecordList,
  parseImageUploadResponse,
  parseResponse,
  type ImageFolder,
  type ImageRecord,
} from '../../../shared/contracts/index.ts'
import {
  cacheAddImages,
  cachePatchFolder,
  cacheRemoveImage,
  cacheUpdateImage,
  hasFolderCache,
  hasImageCache,
  setFolderCache,
  setImageCache,
} from './cache.ts'
import { collectImageDimensions, uploadImagesLocal } from './browserFiles.ts'
import { getLocalFolders, getLocalImages, saveLocalFolders, saveLocalImages } from './localStore.ts'
import { normalizeImageRecord } from './normalizers.ts'

export async function uploadImagesToAPI(files: File[], folders?: string[]): Promise<ImageRecord[]> {
  const dimsMap = await collectImageDimensions(files)
  const formData = new FormData()
  files.forEach(f => formData.append('files', f))
  if (folders && folders.length > 0) formData.append('folders', JSON.stringify(folders))
  if (dimsMap.size > 0) formData.append('dimensions', JSON.stringify(Object.fromEntries(dimsMap)))

  try {
    const res = await fetch(`${API_BASE}/api/images/upload`, {
      method: 'POST',
      headers: authHeaders(),
      body: formData,
      credentials: 'include',
    })
    if (res.ok) {
      const data = parseImageUploadResponse(await res.json())
      const images = data.images
      for (let i = 0; i < images.length; i++) {
        const dims = dimsMap.get(String(i))
        if (dims) {
          images[i].width = dims.width
          images[i].height = dims.height
          images[i].aspectRatio = dims.aspectRatio
        }
      }
      cacheAddImages(images)
      return images
    }
    console.error('[API] Upload failed: HTTP', res.status, await res.text().catch(() => ''))
  } catch (e) {
    console.error('[API] Upload network error:', e)
  }

  return uploadImagesLocal(files, folders?.[0])
}

export async function fetchImagesFromAPI(): Promise<ImageRecord[]> {
  try {
    const res = await fetch(`${API_BASE}/api/images`, { credentials: 'include' })
    if (res.ok) {
      const raw = parseImageRecordList(await res.json())
      if (raw.length === 0) {
        const ls = getLocalImages()
        if (ls.length > 0) return ls
      }
      return raw.map(normalizeImageRecord)
    }
  } catch {
    // fall through
  }
  return getLocalImages()
}

export async function deleteImageViaAPI(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/images/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(),
      credentials: 'include',
    })
    if (res.ok) {
      cacheRemoveImage(id)
      return true
    }
    console.error('[API] Delete image failed: HTTP', res.status)
    return false
  } catch (e) {
    console.error('[API] Delete image network error:', e)
    return false
  }
}

export async function updateImageViaAPI(id: string, patch: Partial<ImageRecord>): Promise<boolean> {
  const payload = parseImagePatch(patch)
  try {
    const res = await fetch(`${API_BASE}/api/images/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: jsonAuthHeaders(),
      body: JSON.stringify(payload),
      credentials: 'include',
    })
    if (res.ok) {
      parseResponse(okResponseSchema, await res.json())
      cacheUpdateImage(id, payload)
      return true
    }
    console.error('[API] Update image failed: HTTP', res.status)
    return false
  } catch (e) {
    console.error('[API] Update image network error:', e)
    return false
  }
}

export async function fetchFoldersFromAPI(): Promise<ImageFolder[]> {
  try {
    const res = await fetch(`${API_BASE}/api/image-folders`, { credentials: 'include' })
    if (res.ok) {
      const apiData = parseImageFolderList(await res.json())
      if (apiData.length === 0) {
        const lsData = getLocalFolders()
        if (lsData.length > 0) {
          saveFoldersToAPI(lsData)
          return lsData
        }
      }
      return apiData
    }
  } catch {
    // fall through
  }
  return getLocalFolders()
}

export async function saveFoldersToAPI(folders: ImageFolder[]): Promise<boolean> {
  const payload = parseImageFolderList(folders)
  try {
    const res = await fetch(`${API_BASE}/api/image-folders`, {
      method: 'PUT',
      headers: jsonAuthHeaders(),
      body: JSON.stringify(payload),
      credentials: 'include',
    })
    if (res.ok) {
      parseResponse(countedOkResponseSchema, await res.json())
      setFolderCache(payload)
      return true
    }
    console.error('[API] Save folders failed: HTTP', res.status)
    return false
  } catch (e) {
    console.error('[API] Save folders network error:', e)
    return false
  }
}

export async function renameFolderViaAPI(id: string, patch: { name?: string; parentId?: string | null }): Promise<boolean> {
  const payload = parseResponse(imageFolderPatchSchema, patch)
  try {
    const res = await fetch(`${API_BASE}/api/image-folders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: jsonAuthHeaders(),
      body: JSON.stringify(payload),
      credentials: 'include',
    })
    if (res.ok) {
      parseResponse(okResponseSchema, await res.json())
      cachePatchFolder(id, payload)
    }
    return res.ok
  } catch {
    return false
  }
}

export async function initImageStore(): Promise<void> {
  try {
    const [images, folders] = await Promise.all([
      fetchImageListFromAPI('/api/images'),
      fetchImageFolderListFromAPI('/api/image-folders'),
    ])
    setImageCache(images)
    setFolderCache(folders)
    saveLocalImages(images)
    saveLocalFolders(folders)
  } catch {
    if (!hasImageCache()) setImageCache(getLocalImages())
    if (!hasFolderCache()) setFolderCache(getLocalFolders())
  }
}

async function fetchImageListFromAPI(path: string): Promise<ImageRecord[]> {
  const res = await fetch(`${API_BASE}${path}?t=${Date.now()}`, { credentials: 'include' })
  if (!res.ok) throw new Error(`API ${res.status}`)
  return parseImageRecordList(await res.json())
}

async function fetchImageFolderListFromAPI(path: string): Promise<ImageFolder[]> {
  const res = await fetch(`${API_BASE}${path}?t=${Date.now()}`, { credentials: 'include' })
  if (!res.ok) throw new Error(`API ${res.status}`)
  return parseImageFolderList(await res.json())
}

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  return token ? { Authorization: `Bearer ${token}` } : {}
}

function jsonAuthHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    ...authHeaders(),
  }
}

import { API_BASE, AUTH_TOKEN_KEY } from '../../../shared/api/config.ts'
import {
  imageFolderPayloadSchema,
  parseImageFoldersResponse,
  parseResponse,
} from '../../../shared/contracts/index.ts'
import { cacheAddFolderToImages, cacheUpdateImageFolders } from './cache.ts'
import { getLocalImages, saveLocalImages } from './localStore.ts'

export function moveImagesToFolder(ids: string[], folder: string): void {
  const images = getLocalImages()
  for (const img of images) {
    if (ids.includes(img.id)) {
      const folders = img.folders || []
      if (!folders.includes(folder)) folders.push(folder)
      img.folders = folders
    }
  }
  saveLocalImages(images)
  ids.forEach(id => {
    const payload = parseResponse(imageFolderPayloadSchema, { folderName: folder })
    fetch(`${API_BASE}/api/images/${encodeURIComponent(id)}/folders`, {
      method: 'POST',
      headers: jsonAuthHeaders(),
      body: JSON.stringify(payload),
      credentials: 'include',
    }).catch(() => {})
  })
  cacheAddFolderToImages(ids, folder)
}

export async function addImageToFolder(imageId: string, folderName: string): Promise<boolean> {
  const payload = parseResponse(imageFolderPayloadSchema, { folderName })
  try {
    const res = await fetch(`${API_BASE}/api/images/${encodeURIComponent(imageId)}/folders`, {
      method: 'POST',
      headers: jsonAuthHeaders(),
      body: JSON.stringify(payload),
      credentials: 'include',
    })
    if (res.ok) {
      const data = parseImageFoldersResponse(await res.json())
      cacheUpdateImageFolders(imageId, data.folders || [])
      return true
    }
  } catch {
    // fall through
  }
  return false
}

export async function removeImageFromFolder(imageId: string, folderName: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/images/${encodeURIComponent(imageId)}/folders/${encodeURIComponent(folderName)}`, {
      method: 'DELETE',
      headers: authHeaders(),
      credentials: 'include',
    })
    if (res.ok) {
      const data = parseImageFoldersResponse(await res.json())
      cacheUpdateImageFolders(imageId, data.folders || [])
      return true
    }
  } catch {
    // fall through
  }
  return false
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

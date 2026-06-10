import { API_BASE, AUTH_TOKEN_KEY } from '../../shared/api/config.ts'
import {
  countedOkResponseSchema,
  imageFolderPayloadSchema,
  imageFolderPatchSchema,
  okResponseSchema,
  parseImageFolderList,
  parseImageFoldersResponse,
  parseImagePatch,
  parseImageRecordList,
  parseImageUploadResponse,
  parseResponse,
  type ImageFolder,
  type ImageRecord,
} from '../../shared/contracts/index.ts'

const LS_IMAGES_KEY = 'admin_local_images'
const LS_FOLDERS_KEY = 'admin_local_folders'

let imageCache: ImageRecord[] | null = null
let folderCache: ImageFolder[] | null = null

export async function uploadImagesToAPI(files: File[], folders?: string[]): Promise<ImageRecord[]> {
  const dimsMap = new Map<string, { width: number; height: number; aspectRatio: number }>()
  await Promise.all(
    files.map(async (f, i) => {
      try {
        const dims = await extractImageDimensions(f)
        dimsMap.set(String(i), dims)
      } catch {
        // Dimension extraction is best effort.
      }
    }),
  )

  const formData = new FormData()
  files.forEach(f => formData.append('files', f))
  if (folders && folders.length > 0) formData.append('folders', JSON.stringify(folders))
  if (dimsMap.size > 0) formData.append('dimensions', JSON.stringify(Object.fromEntries(dimsMap)))

  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`

  try {
    const res = await fetch(`${API_BASE}/api/images/upload`, {
      method: 'POST',
      headers,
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

function extractImageDimensions(file: File): Promise<{ width: number; height: number; aspectRatio: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve({
        width: img.naturalWidth,
        height: img.naturalHeight,
        aspectRatio: img.naturalWidth / img.naturalHeight,
      })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to load image'))
    }
    img.src = url
  })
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
      return raw.map(r => ({
        ...r,
        folders: r.folders || [],
        alt: (r.altEn || r.altZh) ? { en: r.altEn || '', zh: r.altZh || '' } : undefined,
        description: (r.descEn || r.descZh) ? { en: r.descEn || '', zh: r.descZh || '' } : undefined,
      }))
    }
  } catch {
    // fall through
  }
  return getLocalImages()
}

export async function deleteImageViaAPI(id: string): Promise<boolean> {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  try {
    const res = await fetch(`${API_BASE}/api/images/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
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
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  const payload = parseImagePatch(patch)
  try {
    const res = await fetch(`${API_BASE}/api/images/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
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
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  const payload = parseImageFolderList(folders)
  try {
    const res = await fetch(`${API_BASE}/api/image-folders`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
      credentials: 'include',
    })
    if (res.ok) {
      parseResponse(countedOkResponseSchema, await res.json())
      cacheSetFolders(payload)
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
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  const payload = parseResponse(imageFolderPatchSchema, patch)
  try {
    const res = await fetch(`${API_BASE}/api/image-folders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
      credentials: 'include',
    })
    if (res.ok) {
      parseResponse(okResponseSchema, await res.json())
      if (folderCache) {
        const folder = folderCache.find(item => item.id === id)
        if (folder) {
          if (payload.name) folder.name = payload.name
          if (payload.parentId !== undefined) folder.parentId = payload.parentId
        }
      }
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
    imageCache = images
    folderCache = folders
    localStorage.setItem(LS_IMAGES_KEY, JSON.stringify(images))
    localStorage.setItem(LS_FOLDERS_KEY, JSON.stringify(folders))
  } catch {
    if (!imageCache) imageCache = getLocalImages()
    if (!folderCache) folderCache = getLocalFolders()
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

export function getCachedImages(): ImageRecord[] {
  if (!imageCache) imageCache = getLocalImages()
  return imageCache || []
}

export function getCachedFolders(): ImageFolder[] {
  if (!folderCache) folderCache = getLocalFolders()
  return folderCache || []
}

function cacheAddImages(images: ImageRecord[]): void {
  if (imageCache) imageCache = [...images, ...imageCache]
}

function cacheRemoveImage(id: string): void {
  if (imageCache) imageCache = imageCache.filter(i => i.id !== id)
}

function cacheUpdateImage(id: string, patch: Partial<ImageRecord>): void {
  if (!imageCache) return
  const idx = imageCache.findIndex(i => i.id === id)
  if (idx >= 0) imageCache[idx] = { ...imageCache[idx], ...patch }
}

function cacheSetFolders(folders: ImageFolder[]): void {
  folderCache = folders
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
  localStorage.setItem(LS_IMAGES_KEY, JSON.stringify([...records, ...existing]))
  cacheAddImages(records)
}

export function removeLocalImage(id: string): void {
  const filtered = getLocalImages().filter(i => i.id !== id)
  localStorage.setItem(LS_IMAGES_KEY, JSON.stringify(filtered))
  cacheRemoveImage(id)
}

export function updateLocalImage(id: string, patch: Partial<ImageRecord>): void {
  const images = getLocalImages()
  const idx = images.findIndex(i => i.id === id)
  if (idx < 0) return
  images[idx] = { ...images[idx], ...patch }
  localStorage.setItem(LS_IMAGES_KEY, JSON.stringify(images))
  cacheUpdateImage(id, patch)
}

export function moveImagesToFolder(ids: string[], folder: string): void {
  const images = getLocalImages()
  for (const img of images) {
    if (ids.includes(img.id)) {
      const folders = img.folders || []
      if (!folders.includes(folder)) folders.push(folder)
      img.folders = folders
    }
  }
  localStorage.setItem(LS_IMAGES_KEY, JSON.stringify(images))
  ids.forEach(id => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY)
    const payload = parseResponse(imageFolderPayloadSchema, { folderName: folder })
    fetch(`${API_BASE}/api/images/${encodeURIComponent(id)}/folders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(payload),
      credentials: 'include',
    }).catch(() => {})
  })
  ids.forEach(id => {
    if (imageCache) {
      const img = imageCache.find(i => i.id === id)
      if (img) {
        const folders = img.folders || []
        if (!folders.includes(folder)) img.folders = [...folders, folder]
      }
    }
  })
}

export async function addImageToFolder(imageId: string, folderName: string): Promise<boolean> {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  const payload = parseResponse(imageFolderPayloadSchema, { folderName })
  try {
    const res = await fetch(`${API_BASE}/api/images/${encodeURIComponent(imageId)}/folders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(payload),
      credentials: 'include',
    })
    if (res.ok) {
      const data = parseImageFoldersResponse(await res.json())
      if (imageCache) {
        const img = imageCache.find(i => i.id === imageId)
        if (img) img.folders = data.folders || []
      }
      return true
    }
  } catch {
    // fall through
  }
  return false
}

export async function removeImageFromFolder(imageId: string, folderName: string): Promise<boolean> {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  try {
    const res = await fetch(`${API_BASE}/api/images/${encodeURIComponent(imageId)}/folders/${encodeURIComponent(folderName)}`, {
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    })
    if (res.ok) {
      const data = parseImageFoldersResponse(await res.json())
      if (imageCache) {
        const img = imageCache.find(i => i.id === imageId)
        if (img) img.folders = data.folders || []
      }
      return true
    }
  } catch {
    // fall through
  }
  return false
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
  localStorage.setItem(LS_FOLDERS_KEY, JSON.stringify(folders))
  if (folderCache) folderCache = [...folders]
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
  localStorage.setItem(LS_FOLDERS_KEY, JSON.stringify(remaining))
  if (folderCache) folderCache = remaining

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
  if (changed) localStorage.setItem(LS_IMAGES_KEY, JSON.stringify(images))
  if (changed && imageCache) {
    for (const img of imageCache) {
      const folders = img.folders || []
      img.folders = folders.filter(name => !folderNames.has(name))
    }
  }
}

export function getFolderPathMap(): Map<string, ImageFolder> {
  const map = new Map<string, ImageFolder>()
  for (const folder of getLocalFolders()) map.set(folder.name, folder)
  return map
}

async function uploadImagesLocal(files: File[], _folder?: string): Promise<ImageRecord[]> {
  const { compressToWebP } = await import('./imageCompress.ts')
  const recs: ImageRecord[] = []

  for (const file of files) {
    if (!file.type.startsWith('image/')) continue
    if (file.size > 10 * 1024 * 1024) continue

    try {
      const compressed = await compressToWebP(file)
      recs.push({
        id: crypto.randomUUID(),
        filename: file.name,
        url: compressed.url,
        webpUrl: compressed.webpUrl,
        size: compressed.originalSize,
        webpSize: compressed.webpSize,
        width: compressed.width,
        height: compressed.height,
        aspectRatio: compressed.aspectRatio,
        uploadedAt: new Date().toISOString(),
      })
    } catch {
      recs.push({
        id: crypto.randomUUID(),
        filename: file.name,
        url: await toDataURL(file),
        size: file.size,
        uploadedAt: new Date().toISOString(),
      })
    }
  }

  if (recs.length > 0) addLocalImages(recs)
  return recs
}

function toDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

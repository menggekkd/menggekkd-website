/**
 * Admin API Client
 * ─────────────────────────────────────────────────────────────────────────────
 * Abstraction layer for all admin backend operations.
 *
 * In production, these calls go to a Cloudflare Worker API.
 * In dev/local, they fall back to client-side stubs (localStorage).
 *
 * Interface design allows swapping the backend without touching UI code.
 */

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

import type { LocalizedString } from '../../data/i18n.ts'

export interface ImageRecord {
  id: string
  filename: string
  url: string              // original format data-URL or Worker-served URL
  webpUrl?: string         // WebP compressed version
  thumbnailUrl?: string
  size: number             // original file size in bytes
  webpSize?: number        // WebP file size in bytes
  width?: number           // natural pixel width
  height?: number          // natural pixel height
  aspectRatio?: number     // width / height
  uploadedAt: string
  folders?: string[]       // v2: multiple folder memberships
  tags?: string[]          // user-defined tags
  alt?: LocalizedString    // alt text / caption (bilingual)
  description?: LocalizedString  // longer description / notes (bilingual)
}

export interface ImageFolder {
  id: string
  name: string
  parentId: string | null  // null = root level
  createdAt: string
}

export interface ContentRecord {
  id: string
  slug: string
  title: string
  body: string          // Markdown content
  updatedAt: string
  category: 'page' | 'document' | 'block'
}

export interface AssetRecord {
  id: string
  name: string
  type: 'image' | 'video' | 'model' | 'other'
  url: string
  meta: Record<string, string>
  updatedAt: string
}

export interface AdminStats {
  imageCount: number
  contentCount: number
  assetCount: number
  totalStorageBytes: number
}

// ══════════════════════════════════════════════════════════════════════════════
// API Configuration
// ══════════════════════════════════════════════════════════════════════════════

const API_BASE = import.meta.env.PROD
  ? 'https://api.menggekkd.me'  // Production Worker URL
  : 'http://localhost:8787'       // Dev: local wrangler

const AUTH_TOKEN_KEY = 'admin_auth_token'
const AUTH_COOKIE_KEY = 'admin_auth'

function getToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY)
}

function setToken(token: string): void {
  localStorage.setItem(AUTH_TOKEN_KEY, token)
  // Also set a cross-subdomain cookie for docs.menggekkd.me access
  document.cookie = `${AUTH_COOKIE_KEY}=1; domain=.menggekkd.me; path=/; max-age=86400; SameSite=Lax; Secure`
}

function clearToken(): void {
  localStorage.removeItem(AUTH_TOKEN_KEY)
  // Clear the cross-subdomain cookie
  document.cookie = `${AUTH_COOKIE_KEY}=; domain=.menggekkd.me; path=/; max-age=0; SameSite=Lax; Secure`
}

// ══════════════════════════════════════════════════════════════════════════════
// HTTP Helpers
// ══════════════════════════════════════════════════════════════════════════════

async function request<T>(
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {}
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }

  // Abort slow requests (Worker not running locally or network issue)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 3000)

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      credentials: 'include',
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: res.statusText }))
      throw new ApiError(res.status, err.message || 'Request failed')
    }

    return res.json()
  } finally {
    clearTimeout(timeoutId)
  }
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// Auth API
// ══════════════════════════════════════════════════════════════════════════════

export async function login(password: string): Promise<string> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
    credentials: 'include',
  })

  if (res.ok) {
    const { token } = await res.json()
    setToken(token)
    return token
  }

  const errText = await res.text().catch(() => 'Network error')
  console.error('[API] Login failed:', res.status, errText)
  throw new ApiError(res.status || 0, `Login failed — check your connection`)
}

export function logout(): void {
  fetch(`${API_BASE}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  }).catch(() => {})
  clearToken()
}

export function isAuthenticated(): boolean {
  return !!getToken()
}

// ══════════════════════════════════════════════════════════════════════════════
// Image API
// ══════════════════════════════════════════════════════════════════════════════

export async function listImages(): Promise<ImageRecord[]> {
  return request('GET', '/api/images')
}

export async function uploadImages(files: FileList | File[]): Promise<ImageRecord[]> {
  const formData = new FormData()
  const fileArray = Array.from(files)
  fileArray.forEach(f => formData.append('files', f))
  return request('POST', '/api/images/upload', formData)
}

export async function deleteImage(id: string): Promise<void> {
  return request('DELETE', `/api/images/${id}`)
}

export async function getImageUrl(id: string): Promise<string> {
  const rec = await request<ImageRecord>('GET', `/api/images/${id}`)
  return rec.url
}

// ══════════════════════════════════════════════════════════════════════════════
// Content API
// ══════════════════════════════════════════════════════════════════════════════

export async function listContent(): Promise<ContentRecord[]> {
  return request('GET', '/api/content')
}

export async function getContent(slug: string): Promise<ContentRecord> {
  return request('GET', `/api/content/${slug}`)
}

export async function saveContent(record: Partial<ContentRecord> & { slug: string }): Promise<ContentRecord> {
  return request('PUT', `/api/content/${record.slug}`, record)
}

export async function deleteContent(slug: string): Promise<void> {
  return request('DELETE', `/api/content/${slug}`)
}

// ══════════════════════════════════════════════════════════════════════════════
// Assets API
// ══════════════════════════════════════════════════════════════════════════════

export async function listAssets(): Promise<AssetRecord[]> {
  return request('GET', '/api/assets')
}

export async function saveAsset(record: Partial<AssetRecord> & { name: string }): Promise<AssetRecord> {
  return request('PUT', `/api/assets/${record.name}`, record)
}

export async function deleteAsset(name: string): Promise<void> {
  return request('DELETE', `/api/assets/${name}`)
}

// ══════════════════════════════════════════════════════════════════════════════
// Stats API
// ══════════════════════════════════════════════════════════════════════════════

export async function getStats(): Promise<AdminStats> {
  return request('GET', '/api/stats')
}

// ══════════════════════════════════════════════════════════════════════════════
// Local Storage Fallbacks (for when Worker is not deployed)
// ══════════════════════════════════════════════════════════════════════════════

const LS_IMAGES_KEY  = 'admin_local_images'
const LS_CONTENT_KEY = 'admin_local_content'
const LS_ASSETS_KEY  = 'admin_local_assets'

// ══════════════════════════════════════════════════════════════════════════════
// Image API (Worker KV backend)
// ══════════════════════════════════════════════════════════════════════════════

/** Upload images to Worker – sends as multipart FormData. Falls back to localStorage on failure. */
export async function uploadImagesToAPI(files: File[], folders?: string[]): Promise<ImageRecord[]> {
  // Extract dimensions before upload (Worker can't run Image() in its runtime)
  const dimsMap = new Map<string, { width: number; height: number; aspectRatio: number }>()
  await Promise.all(
    files.map(async (f, i) => {
      try {
        const dims = await extractImageDimensions(f)
        dimsMap.set(String(i), dims)
      } catch { /* skip if extraction fails */ }
    })
  )

  const formData = new FormData()
  files.forEach(f => formData.append('files', f))
  if (folders && folders.length > 0) formData.append('folders', JSON.stringify(folders))
  // Send dimensions as JSON so Worker can store them
  if (dimsMap.size > 0) {
    formData.append('dimensions', JSON.stringify(Object.fromEntries(dimsMap)))
  }

  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  const headers: Record<string, string> = {}
  if (token) headers['Authorization'] = `Bearer ${token}`

  try {
    const res = await fetch(`${API_BASE}/api/images/upload`, {
      method: 'POST',
      headers,
      body: formData,
      credentials: 'include',
    })
    if (res.ok) {
      const data = await res.json()
      const images: ImageRecord[] = data.images || []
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

  // Fallback: compress + store locally
  return uploadImagesLocal(files, folders?.[0])
}

/** Extract width, height, aspectRatio from an image File using browser APIs */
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

/** Fetch image list from Worker. Falls back to localStorage. */
export async function fetchImagesFromAPI(): Promise<ImageRecord[]> {
  try {
    const res = await fetch(`${API_BASE}/api/images`, { credentials: 'include' })
    if (res.ok) {
      const raw = await res.json()
      // If API is empty but localStorage has data (offline uploads), keep localStorage
      if (raw.length === 0) {
        const ls = getLocalImages()
        if (ls.length > 0) return ls
      }
      // D1 returns flat fields — convert to LocalizedString format
      return raw.map((r: Record<string, unknown>) => ({
        ...r,
        folders: (r.folders as string[]) || [],
        alt: (r.altEn || r.altZh) ? { en: (r.altEn as string) || '', zh: (r.altZh as string) || '' } : undefined,
        description: (r.descEn || r.descZh) ? { en: (r.descEn as string) || '', zh: (r.descZh as string) || '' } : undefined,
      })) as ImageRecord[]
    }
  } catch { /* fall through */ }
  return getLocalImages()
}

/** Delete an image via Worker API. Falls back to localStorage. */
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

/** Update image metadata via Worker API. */
export async function updateImageViaAPI(id: string, patch: Partial<ImageRecord>): Promise<boolean> {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  try {
    const res = await fetch(`${API_BASE}/api/images/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(patch),
      credentials: 'include',
    })
    if (res.ok) {
      cacheUpdateImage(id, patch)
      return true
    }
    console.error('[API] Update image failed: HTTP', res.status)
    return false
  } catch (e) {
    console.error('[API] Update image network error:', e)
    return false
  }
}

// ── Folder API ──────────────────────────────────────────────────────────

export async function fetchFoldersFromAPI(): Promise<ImageFolder[]> {
  try {
    const res = await fetch(`${API_BASE}/api/image-folders`, { credentials: 'include' })
    if (res.ok) {
      const apiData = await res.json()
      // Merge: if API is empty but localStorage has data, keep localStorage (offline-created folders)
      if (apiData.length === 0) {
        const lsData = getLocalFolders()
        if (lsData.length > 0) {
          // Re-sync localStorage folders to API
          saveFoldersToAPI(lsData)
          return lsData
        }
      }
      return apiData
    }
  } catch { /* fall through */ }
  return getLocalFolders()
}

export async function saveFoldersToAPI(folders: ImageFolder[]): Promise<boolean> {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  try {
    const res = await fetch(`${API_BASE}/api/image-folders`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(folders),
      credentials: 'include',
    })
    if (res.ok) {
      cacheSetFolders(folders)
      return true
    }
    console.error('[API] Save folders failed: HTTP', res.status)
    return false
  } catch (e) {
    console.error('[API] Save folders network error:', e)
    return false
  }
}

/** Rename or move a folder via Worker API */
export async function renameFolderViaAPI(id: string, patch: { name?: string; parentId?: string | null }): Promise<boolean> {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  try {
    const res = await fetch(`${API_BASE}/api/image-folders/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(patch),
      credentials: 'include',
    })
    if (res.ok && _folderCache) {
      const f = _folderCache.find(fd => fd.id === id)
      if (f) {
        if (patch.name) f.name = patch.name
        if (patch.parentId !== undefined) f.parentId = patch.parentId
      }
    }
    return res.ok
  } catch { return false }
}

// ══════════════════════════════════════════════════════════════════════════════
// Local Storage (kept as fallback)
// ══════════════════════════════════════════════════════════════════════════════

// ── In-memory cache (API primary, localStorage mirror) ──────────────────

let _imageCache: ImageRecord[] | null = null
let _folderCache: ImageFolder[] | null = null

/** Initialise image store from API. Always refreshes cache from server. */
export async function initImageStore(): Promise<void> {
  try {
    const [images, folders] = await Promise.all([
      fetchFromAPI('/api/images'),
      fetchFromAPI('/api/image-folders'),
    ])
    // API is the source of truth — replace both cache and localStorage
    _imageCache = images as ImageRecord[]
    _folderCache = folders as ImageFolder[]
    localStorage.setItem('admin_local_images', JSON.stringify(images))
    localStorage.setItem('admin_local_folders', JSON.stringify(folders))
  } catch {
    // API unreachable — keep existing cache
    if (!_imageCache) _imageCache = getLocalImages()
    if (!_folderCache) _folderCache = getLocalFolders()
  }
}

/** Generic API fetch helper — throws on network error, returns [] on empty */
async function fetchFromAPI(path: string): Promise<unknown[]> {
  const res = await fetch(`${API_BASE}${path}?t=${Date.now()}`, { credentials: 'include' })
  if (!res.ok) throw new Error(`API ${res.status}`)
  return res.json()
}

/** Sync read from cache */
export function getCachedImages(): ImageRecord[] {
  if (!_imageCache) {
    _imageCache = getLocalImages()
  }
  return _imageCache || []
}

export function getCachedFolders(): ImageFolder[] {
  if (!_folderCache) {
    _folderCache = getLocalFolders()
  }
  return _folderCache || []
}

/** Update the in-memory cache after mutations (keeps UI in sync without refresh) */
function cacheAddImages(images: ImageRecord[]): void {
  if (_imageCache) _imageCache = [...images, ..._imageCache]
}

function cacheRemoveImage(id: string): void {
  if (_imageCache) _imageCache = _imageCache.filter(i => i.id !== id)
}

function cacheUpdateImage(id: string, patch: Partial<ImageRecord>): void {
  if (!_imageCache) return
  const idx = _imageCache.findIndex(i => i.id === id)
  if (idx >= 0) _imageCache[idx] = { ..._imageCache[idx], ...patch }
}

function cacheSetFolders(folders: ImageFolder[]): void {
  _folderCache = folders
}

export function getLocalImages(): ImageRecord[] {
  try { return JSON.parse(localStorage.getItem(LS_IMAGES_KEY) || '[]') } catch { return [] }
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

/** Update metadata for a single image (merges with existing record) */
export function updateLocalImage(id: string, patch: Partial<ImageRecord>): void {
  const images = getLocalImages()
  const idx = images.findIndex(i => i.id === id)
  if (idx < 0) return
  images[idx] = { ...images[idx], ...patch }
  localStorage.setItem(LS_IMAGES_KEY, JSON.stringify(images))
  cacheUpdateImage(id, patch)
}

/** Move images to a folder */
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
  // Sync to API
  ids.forEach(id => {
    // POST to add folder
    const token = localStorage.getItem(AUTH_TOKEN_KEY)
    fetch(`${API_BASE}/api/images/${encodeURIComponent(id)}/folders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ folderName: folder }),
      credentials: 'include',
    }).catch(() => {})
  })
  // Update cache
  ids.forEach(id => {
    if (_imageCache) {
      const img = _imageCache.find(i => i.id === id)
      if (img) {
        const f = img.folders || []
        if (!f.includes(folder)) img.folders = [...f, folder]
      }
    }
  })
}

// ── Folder membership API ──────────────────────────────────────────────

export async function addImageToFolder(imageId: string, folderName: string): Promise<boolean> {
  const token = localStorage.getItem(AUTH_TOKEN_KEY)
  try {
    const res = await fetch(`${API_BASE}/api/images/${encodeURIComponent(imageId)}/folders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ folderName }),
      credentials: 'include',
    })
    if (res.ok) {
      const data = await res.json()
      // Update cache
      if (_imageCache) {
        const img = _imageCache.find(i => i.id === imageId)
        if (img) img.folders = data.folders || []
      }
      return true
    }
  } catch { /* fall through */ }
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
      const data = await res.json()
      if (_imageCache) {
        const img = _imageCache.find(i => i.id === imageId)
        if (img) img.folders = data.folders || []
      }
      return true
    }
  } catch { /* fall through */ }
  return false
}

// ── Folder management (kept for compatibility) ──────────────────────────

const LS_FOLDERS_KEY = 'admin_local_folders'

export function getLocalFolders(): ImageFolder[] {
  try { return JSON.parse(localStorage.getItem(LS_FOLDERS_KEY) || '[]') } catch { return [] }
}

export function addLocalFolder(folder: ImageFolder): void {
  const folders = getLocalFolders()
  folders.push(folder)
  localStorage.setItem(LS_FOLDERS_KEY, JSON.stringify(folders))
  if (_folderCache) _folderCache = [...folders]
}

export function removeLocalFolder(id: string): void {
  // Recursively collect child folder IDs
  const folders = getLocalFolders()
  const toRemove = new Set<string>()
  const collect = (parentId: string) => {
    toRemove.add(parentId)
    folders.filter(f => f.parentId === parentId).forEach(f => collect(f.id))
  }
  collect(id)
  const remaining = folders.filter(f => !toRemove.has(f.id))
  localStorage.setItem(LS_FOLDERS_KEY, JSON.stringify(remaining))
  if (_folderCache) _folderCache = remaining
  // Move images in deleted folders to root
  const images = getLocalImages()
  const folderNames = new Set(folders.filter(f => toRemove.has(f.id)).map(f => f.name))
  let changed = false
  for (const img of images) {
    const flds = img.folders || []
    const filtered = flds.filter(fn => !folderNames.has(fn))
    if (filtered.length !== flds.length) {
      img.folders = filtered
      changed = true
    }
  }
  if (changed) localStorage.setItem(LS_IMAGES_KEY, JSON.stringify(images))
  // Also update cache for affected images
  if (changed && _imageCache) {
    for (const img of _imageCache) {
      const flds = img.folders || []
      img.folders = flds.filter(fn => !folderNames.has(fn))
    }
  }
}

/** Build a flat path → folder map for quick lookup */
export function getFolderPathMap(): Map<string, ImageFolder> {
  const map = new Map<string, ImageFolder>()
  for (const f of getLocalFolders()) map.set(f.name, f)
  return map
}

export function getLocalContent(): ContentRecord[] {
  try { return JSON.parse(localStorage.getItem(LS_CONTENT_KEY) || '[]') } catch { return [] }
}

export function saveLocalContent(record: ContentRecord): void {
  const existing = getLocalContent()
  const idx = existing.findIndex(c => c.slug === record.slug)
  if (idx >= 0) existing[idx] = record
  else existing.push(record)
  localStorage.setItem(LS_CONTENT_KEY, JSON.stringify(existing))
}

export function deleteLocalContent(slug: string): void {
  const filtered = getLocalContent().filter(c => c.slug !== slug)
  localStorage.setItem(LS_CONTENT_KEY, JSON.stringify(filtered))
}

export function getLocalAssets(): AssetRecord[] {
  try { return JSON.parse(localStorage.getItem(LS_ASSETS_KEY) || '[]') } catch { return [] }
}

export function saveLocalAsset(record: AssetRecord): void {
  const existing = getLocalAssets()
  const idx = existing.findIndex(a => a.name === record.name)
  if (idx >= 0) existing[idx] = record
  else existing.push(record)
  localStorage.setItem(LS_ASSETS_KEY, JSON.stringify(existing))
}

export function deleteLocalAsset(name: string): void {
  const filtered = getLocalAssets().filter(a => a.name !== name)
  localStorage.setItem(LS_ASSETS_KEY, JSON.stringify(filtered))
}

// ══════════════════════════════════════════════════════════════════════════════
// Local upload fallback (used when Worker API is unavailable)
// ══════════════════════════════════════════════════════════════════════════════

async function uploadImagesLocal(files: File[], _folder?: string): Promise<ImageRecord[]> {
  // Dynamic import to avoid circular dependency
  const { compressToWebP } = await import('./imageCompress.ts')
  const recs: ImageRecord[] = []

  for (const f of files) {
    if (!f.type.startsWith('image/')) continue
    if (f.size > 10 * 1024 * 1024) continue

    try {
      const c = await compressToWebP(f)
      recs.push({
        id: crypto.randomUUID(),
        filename: f.name,
        url: c.url,
        webpUrl: c.webpUrl,
        size: c.originalSize,
        webpSize: c.webpSize,
        width: c.width,
        height: c.height,
        aspectRatio: c.aspectRatio,
        uploadedAt: new Date().toISOString(),
      })
    } catch {
      recs.push({
        id: crypto.randomUUID(),
        filename: f.name,
        url: await toDataURL(f),
        size: f.size,
        uploadedAt: new Date().toISOString(),
      })
    }
  }

  if (recs.length > 0) {
    addLocalImages(recs)
  }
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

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

export interface ImageRecord {
  id: string
  filename: string
  url: string
  thumbnailUrl?: string
  size: number
  uploadedAt: string
  category?: string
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

function getToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY)
}

function setToken(token: string): void {
  localStorage.setItem(AUTH_TOKEN_KEY, token)
}

function clearToken(): void {
  localStorage.removeItem(AUTH_TOKEN_KEY)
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
  // In production, this goes to Worker for JWT issuance.
  // For now, use client-side hash verification as fallback.
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  }).catch(() => null)

  if (res?.ok) {
    const { token } = await res.json()
    setToken(token)
    return token
  }

  // Fallback: client-side verification (no Worker available)
  return clientSideLogin(password)
}

/** Client-side fallback authentication */
async function clientSideLogin(password: string): Promise<string> {
  // SHA-256 hash of the admin password (set during initial setup)
  // Default: 'admin123' — CHANGE THIS in production!
  const EXPECTED_HASH = '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9'

  const encoder = new TextEncoder()
  const data = encoder.encode(password)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')

  if (hashHex !== EXPECTED_HASH) {
    throw new ApiError(401, 'Invalid password')
  }

  // Generate a simple session token
  const token = 'admin_' + crypto.randomUUID()
  setToken(token)
  return token
}

export function logout(): void {
  clearToken()
}

export function isAuthenticated(): boolean {
  return !!getToken()
}

// ══════════════════════════════════════════════════════════════════════════════
// Image API
// ══════════════════════════════════════════════════════════════════════════════

export async function listImages(): Promise<ImageRecord[]> {
  return request('GET', '/images')
}

export async function uploadImages(files: FileList | File[]): Promise<ImageRecord[]> {
  const formData = new FormData()
  const fileArray = Array.from(files)
  fileArray.forEach(f => formData.append('files', f))
  return request('POST', '/images/upload', formData)
}

export async function deleteImage(id: string): Promise<void> {
  return request('DELETE', `/images/${id}`)
}

export async function getImageUrl(id: string): Promise<string> {
  const rec = await request<ImageRecord>('GET', `/images/${id}`)
  return rec.url
}

// ══════════════════════════════════════════════════════════════════════════════
// Content API
// ══════════════════════════════════════════════════════════════════════════════

export async function listContent(): Promise<ContentRecord[]> {
  return request('GET', '/content')
}

export async function getContent(slug: string): Promise<ContentRecord> {
  return request('GET', `/content/${slug}`)
}

export async function saveContent(record: Partial<ContentRecord> & { slug: string }): Promise<ContentRecord> {
  return request('PUT', `/content/${record.slug}`, record)
}

export async function deleteContent(slug: string): Promise<void> {
  return request('DELETE', `/content/${slug}`)
}

// ══════════════════════════════════════════════════════════════════════════════
// Assets API
// ══════════════════════════════════════════════════════════════════════════════

export async function listAssets(): Promise<AssetRecord[]> {
  return request('GET', '/assets')
}

export async function saveAsset(record: Partial<AssetRecord> & { name: string }): Promise<AssetRecord> {
  return request('PUT', `/assets/${record.name}`, record)
}

export async function deleteAsset(name: string): Promise<void> {
  return request('DELETE', `/assets/${name}`)
}

// ══════════════════════════════════════════════════════════════════════════════
// Stats API
// ══════════════════════════════════════════════════════════════════════════════

export async function getStats(): Promise<AdminStats> {
  return request('GET', '/stats')
}

// ══════════════════════════════════════════════════════════════════════════════
// Local Storage Fallbacks (for when Worker is not deployed)
// ══════════════════════════════════════════════════════════════════════════════

const LS_IMAGES_KEY  = 'admin_local_images'
const LS_CONTENT_KEY = 'admin_local_content'
const LS_ASSETS_KEY  = 'admin_local_assets'

export function getLocalImages(): ImageRecord[] {
  try { return JSON.parse(localStorage.getItem(LS_IMAGES_KEY) || '[]') } catch { return [] }
}

export function addLocalImages(records: ImageRecord[]): void {
  const existing = getLocalImages()
  localStorage.setItem(LS_IMAGES_KEY, JSON.stringify([...records, ...existing]))
}

export function removeLocalImage(id: string): void {
  const filtered = getLocalImages().filter(i => i.id !== id)
  localStorage.setItem(LS_IMAGES_KEY, JSON.stringify(filtered))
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

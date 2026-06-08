/**
 * Data Bridge — Connects admin panel with website content
 * ─────────────────────────────────────────────────────────────────────────────
 * Provides a unified read/write layer for all content types.
 *
 * Architecture (Production):
 *   admin.menggekkd.me ──PUT──▶  api.menggekkd.me (Worker) ──▶  KV
 *   menggekkd.me        ──GET──▶  api.menggekkd.me (Worker) ──▶  KV
 *   Both share the same KV namespace → real-time sync across subdomains.
 *
 * Architecture (Dev / Fallback):
 *   All reads/writes go through localStorage (single-origin only).
 *
 * Init: call `initDataBridge()` once at app startup (both admin & main site).
 * Getters: synchronous — read from the in-memory cache populated by init.
 * Setters: async — persist to API → update cache → dispatch events.
 */

import type { Artwork } from '../../data/artworks.ts'
import type { EmbedItem } from '../../data/embeds.ts'
import type { IWorkProcess } from '../../data/work-process.ts'
import type { IDocumentData } from '../../data/document.ts'
import {
  adminDocumentSchema,
  artworkListSchema,
  countedOkResponseSchema,
  docFolderListSchema,
  docFolderPatchSchema,
  embedItemListSchema,
  okResponseSchema,
  parseAdminDocumentList,
  parseArtworkList,
  parseDocFolderList,
  parseEmbedItemList,
  parseResponse,
  parseWorkProcessList,
  workProcessListSchema,
  type AdminDocument,
  type DocFolder,
} from '../../shared/contracts/index.ts'

export type { AdminDocument, DocFolder } from '../../shared/contracts/index.ts'

// ══════════════════════════════════════════════════════════════════════════════
// API Configuration
// ══════════════════════════════════════════════════════════════════════════════

const API_BASE = import.meta.env.PROD
  ? 'https://api.menggekkd.me'
  : 'http://localhost:8787'

const AUTH_TOKEN_KEY = 'admin_auth_token'

function getToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY)
}

// ══════════════════════════════════════════════════════════════════════════════
// HTTP helpers (lightweight fetch wrappers)
// ══════════════════════════════════════════════════════════════════════════════

async function apiGet<T>(path: string, parser: (input: unknown) => T[]): Promise<T[]> {
  const token = getToken()
  const headers: Record<string, string> = {}
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${API_BASE}${path}?t=${Date.now()}`, { headers, credentials: 'include' })
  if (!res.ok) throw new Error(`API ${res.status}`)
  return parser(await res.json())
}

async function apiGetOne<T>(path: string, parser: (input: unknown) => T): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {}
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${API_BASE}${path}?t=${Date.now()}`, { headers, credentials: 'include' })
  if (!res.ok) throw new Error(`API ${res.status}`)
  return parser(await res.json())
}

async function apiPut<T>(path: string, data: T[], parser: (input: unknown) => T[]): Promise<boolean> {
  try {
    const payload = parser(data)
    const token = getToken()
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
      credentials: 'include',
    })
    if (!res.ok) {
      console.error(`[Bridge] PUT ${path} failed: HTTP ${res.status}`, await res.text().catch(() => ''))
      // Token expired or invalid — clear it and signal re-auth
      if (res.status === 401) {
        localStorage.removeItem(AUTH_TOKEN_KEY)
        document.cookie = 'admin_auth=; domain=.menggekkd.me; path=/; max-age=0; SameSite=Lax; Secure'
        window.dispatchEvent(new CustomEvent('admin-auth-expired'))
      }
      return false
    }
    parseResponse(countedOkResponseSchema, await res.json())
    return true
  } catch (e) {
    console.error(`[Bridge] PUT ${path} network error:`, e)
    return false
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// In-memory cache (shared between admin writes & main-site reads)
// ══════════════════════════════════════════════════════════════════════════════

const cache = {
  artworks:      [] as Artwork[],
  embeds:        [] as EmbedItem[],
  workProcesses: [] as IWorkProcess[],
  documents:     [] as AdminDocument[],
}

// ══════════════════════════════════════════════════════════════════════════════
// localStorage keys (fallback / dev)
// ══════════════════════════════════════════════════════════════════════════════

const LS_KEYS = {
  artworks:      'admin_data_artworks',
  embeds:        'admin_data_embeds',
  workProcesses: 'admin_data_workProcesses',
  documents:     'admin_data_documents',
} as const

function lsSet<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data))
}

function dispatchChange(key: string): void {
  window.dispatchEvent(new CustomEvent('admin-data-changed', { detail: { key } }))
}

// ══════════════════════════════════════════════════════════════════════════════
// initDataBridge — call once at app startup
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Initialise the data bridge. Always fetches from Worker API;
 * falls back to localStorage only if the API is unreachable.
 *
 * Call this once at startup in both admin.menggekkd.me and menggekkd.me.
 */
export async function initDataBridge(): Promise<void> {
  try {
    const [artworks, embeds, workProcesses, documents] = await Promise.all([
      apiGet<Artwork>('/api/artworks', input => parseArtworkList(input) as Artwork[]),
      apiGet<EmbedItem>('/api/embeds', input => parseEmbedItemList(input) as EmbedItem[]),
      apiGet<IWorkProcess>('/api/work-processes', input => parseWorkProcessList(input) as IWorkProcess[]),
      apiGet<AdminDocument>('/api/documents', parseAdminDocumentList),
    ])

    // API is source of truth — always use its data, sync to localStorage
    cache.artworks = artworks
    cache.embeds = embeds
    cache.workProcesses = workProcesses
    cache.documents = documents

    lsSet(LS_KEYS.artworks, artworks)
    lsSet(LS_KEYS.embeds, embeds)
    lsSet(LS_KEYS.workProcesses, workProcesses)
    lsSet(LS_KEYS.documents, documents)
  } catch {
    // API unreachable — keep existing cache, no op
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// Generic type-safe write (API primary, localStorage mirror)
// ══════════════════════════════════════════════════════════════════════════════

async function saveThroughAPI<T>(
  cacheRef: T[],
  apiPath: string,
  lsKey: string,
  data: T[],
  parser: (input: unknown) => T[],
): Promise<void> {
  // IMPORTANT: copy data before mutating cacheRef, because the caller
  // often passes cache.documents as both cacheRef AND data (same array).
  const snapshot = [...data]
  cacheRef.length = 0
  cacheRef.push(...snapshot)
  lsSet(lsKey, snapshot)
  const ok = await apiPut<T>(apiPath, snapshot, parser)
  if (!ok) {
    // API unreachable — already saved to localStorage, will sync on next init
    console.warn('[Bridge] API unreachable, data saved to localStorage only')
  }
  dispatchChange(lsKey)
}

// ══════════════════════════════════════════════════════════════════════════════
// Artworks
// ══════════════════════════════════════════════════════════════════════════════

/** Synchronous — reads from in-memory cache. Call initDataBridge() first. */
export function getAdminArtworks(): Artwork[] {
  return cache.artworks
}

export async function saveAdminArtworks(data: Artwork[]): Promise<void> {
  await saveThroughAPI(cache.artworks, '/api/artworks', LS_KEYS.artworks, data, input => parseResponse(artworkListSchema, input) as Artwork[])
}

/** Merge: admin overrides take priority over built-in */
export function getMergedArtworks(builtIn: Artwork[]): Artwork[] {
  const admin = cache.artworks
  if (admin.length === 0) return builtIn
  const adminIds = new Set(admin.map(a => a.id))
  return [...admin, ...builtIn.filter(a => !adminIds.has(a.id))]
}

// ══════════════════════════════════════════════════════════════════════════════
// Embeds
// ══════════════════════════════════════════════════════════════════════════════

export function getAdminEmbeds(): EmbedItem[] {
  return cache.embeds
}

export async function saveAdminEmbeds(data: EmbedItem[]): Promise<void> {
  await saveThroughAPI(cache.embeds, '/api/embeds', LS_KEYS.embeds, data, input => parseResponse(embedItemListSchema, input) as EmbedItem[])
}

export function getMergedEmbeds(builtIn: EmbedItem[]): EmbedItem[] {
  const admin = cache.embeds
  if (admin.length === 0) return builtIn
  const adminIds = new Set(admin.map(e => e.id))
  return [...admin, ...builtIn.filter(e => !adminIds.has(e.id))]
}

// ══════════════════════════════════════════════════════════════════════════════
// Work Processes
// ══════════════════════════════════════════════════════════════════════════════

export function getAdminWorkProcesses(): IWorkProcess[] {
  return cache.workProcesses
}

export async function saveAdminWorkProcesses(data: IWorkProcess[]): Promise<void> {
  await saveThroughAPI(cache.workProcesses, '/api/work-processes', LS_KEYS.workProcesses, data, input => parseResponse(workProcessListSchema, input) as IWorkProcess[])
}

export function getMergedWorkProcesses(builtIn: IWorkProcess[]): IWorkProcess[] {
  const admin = cache.workProcesses
  if (admin.length === 0) return builtIn
  const adminIds = new Set(admin.map(w => w.id))
  return [...admin, ...builtIn.filter(w => !adminIds.has(w.id))]
}

// ══════════════════════════════════════════════════════════════════════════════
// Documents
// ══════════════════════════════════════════════════════════════════════════════

export function getAdminDocuments(): AdminDocument[] {
  return cache.documents
}

export async function saveAdminDocuments(data: AdminDocument[]): Promise<void> {
  await saveThroughAPI(cache.documents, '/api/documents', LS_KEYS.documents, data, parseAdminDocumentList)
}

export function getAdminDocument(slug: string): AdminDocument | undefined {
  return cache.documents.find(d => d.slug === slug)
}

export async function fetchAdminDocument(slug: string): Promise<AdminDocument | null> {
  try {
    const doc = await apiGetOne<AdminDocument>(
      `/api/documents/${encodeURIComponent(slug)}`,
      input => parseResponse(adminDocumentSchema, input),
    )
    const idx = cache.documents.findIndex(d => d.slug === doc.slug)
    if (idx >= 0) cache.documents[idx] = doc
    else cache.documents.push(doc)
    return doc
  } catch {
    return null
  }
}

export async function saveAdminDocument(doc: AdminDocument): Promise<void> {
  const idx = cache.documents.findIndex(d => d.slug === doc.slug)
  if (idx >= 0) cache.documents[idx] = doc
  else cache.documents.push(doc)
  await saveAdminDocuments(cache.documents)
}

export async function deleteAdminDocument(slug: string): Promise<void> {
  const filtered = cache.documents.filter(d => d.slug !== slug)
  await saveAdminDocuments(filtered)
}

// ══════════════════════════════════════════════════════════════════════════════
// Document Folders API
// ══════════════════════════════════════════════════════════════════════════════

export async function fetchDocFolders(section: string): Promise<DocFolder[]> {
  try {
    const res = await fetch(`${API_BASE}/api/doc-folders?section=${encodeURIComponent(section)}`, { credentials: 'include' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return parseDocFolderList(await res.json())
  } catch { return [] }
}

export async function saveDocFolders(section: string, folders: DocFolder[]): Promise<boolean> {
  return apiPut(`/api/doc-folders?section=${encodeURIComponent(section)}`, folders, input => parseResponse(docFolderListSchema, input))
}

export async function renameDocFolder(id: string, name: string): Promise<boolean> {
  try {
    const token = getToken()
    const payload = parseResponse(docFolderPatchSchema, { name })
    const res = await fetch(`${API_BASE}/api/doc-folders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(payload),
      credentials: 'include',
    })
    if (res.ok) parseResponse(okResponseSchema, await res.json())
    return res.ok
  } catch { return false }
}

export async function deleteDocFolder(id: string): Promise<boolean> {
  try {
    const token = getToken()
    const res = await fetch(`${API_BASE}/api/doc-folders/${id}`, {
      method: 'DELETE',
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      credentials: 'include',
    })
    if (res.ok) parseResponse(okResponseSchema, await res.json())
    return res.ok
  } catch { return false }
}

/** Convert AdminDocument to IDocumentData for the document page renderer */
import { markdownToHtml } from '../../utils/markdown.ts'

export function adminDocToIDocumentData(doc: AdminDocument, _lang: 'en' | 'zh'): IDocumentData {
  return {
    meta: doc.meta,
    content: {
      en: markdownToHtml(doc.rawContent.en),
      zh: markdownToHtml(doc.rawContent.zh),
    },
    rawContent: doc.rawContent,
    seo: {
      canonicalPath: `/document?slug=${doc.slug}`,
      type: 'article',
    },
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// Export helpers — download data as JSON files
// ══════════════════════════════════════════════════════════════════════════════

export function downloadAsJSON(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function downloadDocAsMarkdown(doc: AdminDocument): void {
  const frontmatter = JSON.stringify({
    title: doc.meta.title,
    summary: doc.meta.summary,
    date: doc.meta.date,
    dateLabel: doc.meta.dateLabel,
    dateDisplay: doc.meta.dateDisplay,
    badges: doc.meta.badges,
    canonicalPath: `/document?slug=${doc.slug}`,
    type: 'article',
  }, null, 2)

  const content = `---
${frontmatter}
---

${doc.rawContent.en}

:::lang zh
${doc.rawContent.zh}
:::
`
  const blob = new Blob([content], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${doc.slug}.md`
  a.click()
  URL.revokeObjectURL(url)
}

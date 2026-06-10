/**
 * Shared Content Bridge
 * ─────────────────────────────────────────────────────────────────────────────
 * Shared read/write layer for portfolio content and documents.
 *
 * Admin UI writes through this module, while public/docs pages use the same
 * cache and read helpers without depending on src/admin.
 */

import type { Artwork } from '../../data/artworks.ts'
import type { EmbedItem } from '../../data/embeds.ts'
import type { IWorkProcess } from '../../data/work-process.ts'
import type { IDocumentData } from '../../data/document.ts'
import { markdownToHtml } from '../../utils/markdown.ts'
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
} from '../contracts/index.ts'
import { API_BASE, AUTH_TOKEN_KEY } from '../api/config.ts'
import { authHeaders, getAuthToken } from '../api/authToken.ts'

export type { AdminDocument, DocFolder } from '../contracts/index.ts'

function getToken(): string | null {
  return getAuthToken()
}

async function apiGet<T>(path: string, parser: (input: unknown) => T[]): Promise<T[]> {
  const headers = authHeaders()
  const res = await fetch(`${API_BASE}${path}?t=${Date.now()}`, { headers, credentials: 'include' })
  if (!res.ok) throw new Error(`API ${res.status}`)
  return parser(await res.json())
}

async function apiGetOne<T>(path: string, parser: (input: unknown) => T): Promise<T> {
  const headers = authHeaders()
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

const cache = {
  artworks: [] as Artwork[],
  embeds: [] as EmbedItem[],
  workProcesses: [] as IWorkProcess[],
  documents: [] as AdminDocument[],
}

const LS_KEYS = {
  artworks: 'admin_data_artworks',
  embeds: 'admin_data_embeds',
  workProcesses: 'admin_data_workProcesses',
  documents: 'admin_data_documents',
} as const

function lsSet<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data))
}

function dispatchChange(key: string): void {
  window.dispatchEvent(new CustomEvent('admin-data-changed', { detail: { key } }))
}

export async function initDataBridge(): Promise<void> {
  try {
    const [artworks, embeds, workProcesses, documents] = await Promise.all([
      apiGet<Artwork>('/api/artworks', input => parseArtworkList(input) as Artwork[]),
      apiGet<EmbedItem>('/api/embeds', input => parseEmbedItemList(input) as EmbedItem[]),
      apiGet<IWorkProcess>('/api/work-processes', input => parseWorkProcessList(input) as IWorkProcess[]),
      apiGet<AdminDocument>('/api/documents', parseAdminDocumentList),
    ])

    cache.artworks = artworks
    cache.embeds = embeds
    cache.workProcesses = workProcesses
    cache.documents = documents

    lsSet(LS_KEYS.artworks, artworks)
    lsSet(LS_KEYS.embeds, embeds)
    lsSet(LS_KEYS.workProcesses, workProcesses)
    lsSet(LS_KEYS.documents, documents)
  } catch {
    // API unreachable: preserve current in-memory cache.
  }
}

async function saveThroughAPI<T>(
  cacheRef: T[],
  apiPath: string,
  lsKey: string,
  data: T[],
  parser: (input: unknown) => T[],
): Promise<void> {
  const snapshot = [...data]
  cacheRef.length = 0
  cacheRef.push(...snapshot)
  lsSet(lsKey, snapshot)
  const ok = await apiPut<T>(apiPath, snapshot, parser)
  if (!ok) console.warn('[Bridge] API unreachable, data saved to localStorage only')
  dispatchChange(lsKey)
}

export function getAdminArtworks(): Artwork[] {
  return cache.artworks
}

export async function saveAdminArtworks(data: Artwork[]): Promise<void> {
  await saveThroughAPI(cache.artworks, '/api/artworks', LS_KEYS.artworks, data, input => parseResponse(artworkListSchema, input) as Artwork[])
}

export function getMergedArtworks(builtIn: Artwork[]): Artwork[] {
  const admin = cache.artworks
  if (admin.length === 0) return builtIn
  const adminIds = new Set(admin.map(a => a.id))
  return [...admin, ...builtIn.filter(a => !adminIds.has(a.id))]
}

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

export async function fetchDocFolders(section: string): Promise<DocFolder[]> {
  try {
    const res = await fetch(`${API_BASE}/api/doc-folders?section=${encodeURIComponent(section)}`, { credentials: 'include' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return parseDocFolderList(await res.json())
  } catch {
    return []
  }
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
  } catch {
    return false
  }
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
  } catch {
    return false
  }
}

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

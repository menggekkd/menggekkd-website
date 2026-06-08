/**
 * Cloudflare Worker — menggekkd Data API
 * ─────────────────────────────────────────────────────────────────────────────
 * Serves as the shared data layer between menggekkd.me (main site) and
 * admin.menggekkd.me (admin panel). All data is persisted in KV.
 *
 * Endpoints:
 *   POST   /api/auth/login        — Authenticate, return token
 *   GET    /api/artworks          — List all artworks
 *   PUT    /api/artworks          — Replace all artworks
 *   GET    /api/embeds            — List all embeds
 *   PUT    /api/embeds            — Replace all embeds
 *   GET    /api/work-processes    — List all work processes
 *   PUT    /api/work-processes    — Replace all work processes
 *   GET    /api/documents         — List all documents
 *   PUT    /api/documents         — Replace all documents
 */

import {
  adminDocumentListSchema,
  assetUpsertSchema,
  artworkListSchema,
  contentUpsertSchema,
  docFolderListSchema,
  docFolderPatchSchema,
  documentFolderPayloadSchema,
  embedItemListSchema,
  imageDimensionsMapSchema,
  imageFolderListSchema,
  imageFolderPatchSchema,
  imageFolderPayloadSchema,
  imagePatchSchema,
  imageUploadFoldersSchema,
  loginPayloadSchema,
  parseResponse,
  workProcessListSchema,
  type AnySchema,
  type ImagePatch,
  type SchemaOutput,
} from '../src/shared/contracts/index.ts'

interface Env {
  DATA_KV: KVNamespace
  IMAGE_R2: R2Bucket
  DB: D1Database
  ADMIN_PASSWORD_HASH: string
  JWT_SECRET: string
}

const AUTH_COOKIE_NAME = 'admin_token'
const MAX_JSON_BYTES = 512 * 1024
const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_UPLOAD_FILES = 10
const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
}

// ══════════════════════════════════════════════════════════════════════════════
// CORS
// ══════════════════════════════════════════════════════════════════════════════

const ALLOWED_ORIGINS = [
  'https://menggekkd.me',
  'https://admin.menggekkd.me',
  'https://docs.menggekkd.me',
]

function corsHeaders(origin: string | null): HeadersInit {
  const allowOrigin = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0]
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET,PUT,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization,Content-Type',
    'Access-Control-Max-Age': '86400',
  }
}

function json(data: unknown, status = 200, extraHeaders: HeadersInit = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      'Pragma': 'no-cache',
      ...extraHeaders,
    },
  })
}

// ══════════════════════════════════════════════════════════════════════════════
// Auth — simple HMAC token
// ══════════════════════════════════════════════════════════════════════════════

async function createToken(secret: string): Promise<string> {
  const payload = JSON.stringify({
    sub: 'admin',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 86400, // 24 hours
  })
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload))
  const sigHex = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('')
  return `${btoa(payload)}.${sigHex}`
}

async function verifyToken(token: string, secret: string): Promise<boolean> {
  try {
    const [payloadB64, sigHex] = token.split('.')
    if (!payloadB64 || !sigHex) return false
    const payload = atob(payloadB64)
    const { exp } = JSON.parse(payload)
    if (Date.now() / 1000 > exp) return false

    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    )
    const sigBytes = new Uint8Array(sigHex.match(/.{2}/g)!.map(b => parseInt(b, 16)))
    return crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(payload))
  } catch {
    return false
  }
}

function hasSafeBodySize(request: Request, maxBytes: number): boolean {
  const contentLength = request.headers.get('Content-Length')
  if (!contentLength) return true
  const bytes = Number(contentLength)
  return Number.isFinite(bytes) && bytes <= maxBytes
}

async function readJsonBody<T>(request: Request, maxBytes = MAX_JSON_BYTES): Promise<T | null> {
  if (!hasSafeBodySize(request, maxBytes)) return null
  return request.json().catch(() => null) as Promise<T | null>
}

async function parseJsonBody<TSchema extends AnySchema>(
  request: Request,
  schema: TSchema,
  maxBytes = MAX_JSON_BYTES,
): Promise<{ ok: true; data: SchemaOutput<TSchema> } | { ok: false; response: Response }> {
  const body = await readJsonBody<unknown>(request, maxBytes)
  if (body === null) return { ok: false, response: json({ error: 'Invalid body' }, 400) }
  try {
    return { ok: true, data: parseResponse(schema, body) }
  } catch {
    return { ok: false, response: json({ error: 'Invalid payload' }, 400) }
  }
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

function extractToken(request: Request): string | null {
  const auth = request.headers.get('Authorization')
  if (!auth?.startsWith('Bearer ')) return null
  return auth.slice(7)
}

function getCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get('Cookie')
  if (!cookieHeader) return null

  for (const cookie of cookieHeader.split(';')) {
    const [rawName, ...rawValue] = cookie.trim().split('=')
    if (rawName === name) return rawValue.join('=')
  }

  return null
}

function extractAuthToken(request: Request): string | null {
  return extractToken(request) || getCookie(request, AUTH_COOKIE_NAME)
}

async function requireAuth(request: Request, env: Env): Promise<Response | null> {
  const token = extractAuthToken(request)
  if (!token || !(await verifyToken(token, env.JWT_SECRET))) {
    return json({ error: 'Unauthorized' }, 401)
  }
  return null // auth passed
}

async function hasAuth(request: Request, env: Env): Promise<boolean> {
  const token = extractAuthToken(request)
  return !!token && await verifyToken(token, env.JWT_SECRET)
}

function authCookieHeader(token: string, maxAge = 86400): string {
  return `${AUTH_COOKIE_NAME}=${token}; Domain=.menggekkd.me; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`
}

// ══════════════════════════════════════════════════════════════════════════════
// KV helpers
// ══════════════════════════════════════════════════════════════════════════════

async function kvGetList<T>(kv: KVNamespace, key: string): Promise<T[]> {
  const raw = await kv.get(key)
  if (!raw) return []
  try { return JSON.parse(raw) } catch { return [] }
}

async function kvPutList<T>(kv: KVNamespace, key: string, data: T[]): Promise<void> {
  await kv.put(key, JSON.stringify(data))
}

// ══════════════════════════════════════════════════════════════════════════════
// KV key constants
// ══════════════════════════════════════════════════════════════════════════════

const KV_KEYS = {
  artworks: 'data:artworks',
  embeds: 'data:embeds',
  workProcesses: 'data:workProcesses',
  documents: 'data:documents',
  content: 'data:content',
  assets: 'data:assets',
} as const

// ══════════════════════════════════════════════════════════════════════════════
// Router
// ══════════════════════════════════════════════════════════════════════════════

type Handler = (request: Request, env: Env, params: Record<string, string>) => Promise<Response>

interface Route {
  method: string
  pattern: URLPattern
  handler: Handler
}

const routes: Route[] = []

function addRoute(method: string, path: string, handler: Handler): void {
  routes.push({
    method,
    pattern: new URLPattern({ pathname: path }),
    handler,
  })
}

// ── Auth ──────────────────────────────────────────────────────────────────

addRoute('POST', '/api/auth/login', async (request, env, _params) => {
  const parsed = await parseJsonBody(request, loginPayloadSchema)
  if (!parsed.ok) return parsed.response
  const { password } = parsed.data
  if (!password) return json({ error: 'Password required' }, 400)

  const encoder = new TextEncoder()
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(password))
  const hashHex = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('')

  const actual = encoder.encode(hashHex)
  const expected = encoder.encode(env.ADMIN_PASSWORD_HASH)
  if (!bytesEqual(actual, expected)) {
    return json({ error: 'Invalid password' }, 401)
  }

  const token = await createToken(env.JWT_SECRET)
  return json({ token }, 200, { 'Set-Cookie': authCookieHeader(token) })
})

addRoute('POST', '/api/auth/logout', async (_request, _env, _params) => {
  return json({ ok: true }, 200, { 'Set-Cookie': authCookieHeader('', 0) })
})

// ── Artworks (GET public, PUT protected) ──────────────────────────────────

addRoute('GET', '/api/artworks', async (_request, env, _params) => {
  const data = await kvGetList(env.DATA_KV, KV_KEYS.artworks)
  return json(data)
})

addRoute('PUT', '/api/artworks', async (request, env, _params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const parsed = await parseJsonBody(request, artworkListSchema)
  if (!parsed.ok) return parsed.response
  const data = parsed.data
  await kvPutList(env.DATA_KV, KV_KEYS.artworks, data)
  return json({ ok: true, count: data.length })
})

// ── Embeds (GET public, PUT protected) ────────────────────────────────────

addRoute('GET', '/api/embeds', async (_request, env, _params) => {
  const data = await kvGetList(env.DATA_KV, KV_KEYS.embeds)
  return json(data)
})

addRoute('PUT', '/api/embeds', async (request, env, _params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const parsed = await parseJsonBody(request, embedItemListSchema)
  if (!parsed.ok) return parsed.response
  const data = parsed.data
  await kvPutList(env.DATA_KV, KV_KEYS.embeds, data)
  return json({ ok: true, count: data.length })
})

// ── Work Processes (GET public, PUT protected) ────────────────────────────

addRoute('GET', '/api/work-processes', async (_request, env, _params) => {
  const data = await kvGetList(env.DATA_KV, KV_KEYS.workProcesses)
  return json(data)
})

addRoute('PUT', '/api/work-processes', async (request, env, _params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const parsed = await parseJsonBody(request, workProcessListSchema)
  if (!parsed.ok) return parsed.response
  const data = parsed.data
  await kvPutList(env.DATA_KV, KV_KEYS.workProcesses, data)
  return json({ ok: true, count: data.length })
})

// ── Legacy Content/Assets compatibility (KV) ─────────────────────────────

addRoute('GET', '/api/content', async (_request, env, _params) => {
  const data = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_KEYS.content)
  return json(data)
})

addRoute('GET', '/api/content/:slug', async (_request, env, params) => {
  const data = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_KEYS.content)
  const record = data.find(item => item.slug === params.slug)
  if (!record) return json({ error: 'Content not found' }, 404)
  return json(record)
})

addRoute('PUT', '/api/content/:slug', async (request, env, params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const parsed = await parseJsonBody(request, contentUpsertSchema)
  if (!parsed.ok) return parsed.response
  const body = parsed.data
  const data = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_KEYS.content)
  const record = {
    ...body,
    id: body.id || params.slug,
    slug: params.slug,
    title: body.title || params.slug,
    body: body.body || '',
    category: body.category || 'page',
    updatedAt: new Date().toISOString(),
  }
  const idx = data.findIndex(item => item.slug === params.slug)
  if (idx >= 0) data[idx] = record
  else data.push(record)
  await kvPutList(env.DATA_KV, KV_KEYS.content, data)
  return json(record)
})

addRoute('DELETE', '/api/content/:slug', async (request, env, params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const data = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_KEYS.content)
  await kvPutList(env.DATA_KV, KV_KEYS.content, data.filter(item => item.slug !== params.slug))
  return json({ ok: true })
})

addRoute('GET', '/api/assets', async (_request, env, _params) => {
  const data = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_KEYS.assets)
  return json(data)
})

addRoute('PUT', '/api/assets/:name', async (request, env, params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const parsed = await parseJsonBody(request, assetUpsertSchema)
  if (!parsed.ok) return parsed.response
  const body = parsed.data
  const data = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_KEYS.assets)
  const record = {
    ...body,
    id: body.id || params.name,
    name: params.name,
    type: body.type || 'other',
    url: body.url || '',
    meta: body.meta || {},
    updatedAt: new Date().toISOString(),
  }
  const idx = data.findIndex(item => item.name === params.name)
  if (idx >= 0) data[idx] = record
  else data.push(record)
  await kvPutList(env.DATA_KV, KV_KEYS.assets, data)
  return json(record)
})

addRoute('DELETE', '/api/assets/:name', async (request, env, params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const data = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_KEYS.assets)
  await kvPutList(env.DATA_KV, KV_KEYS.assets, data.filter(item => item.name !== params.name))
  return json({ ok: true })
})

// ── Documents (D1 primary, KV cache) ────────────────────────────────────

interface DocRow {
  slug: string
  meta: string
  content_en: string
  content_zh: string
  section: string
  visibility: string
  seo_enabled: number
  seo_title_en: string
  seo_title_zh: string
  seo_desc_en: string
  seo_desc_zh: string
  created_at: string
  updated_at: string
}

function docRowToRecord(row: DocRow): Record<string, unknown> {
  let meta: Record<string, unknown> = {}
  try { meta = JSON.parse(row.meta) } catch { /* keep default */ }
  return {
    slug: row.slug,
    meta,
    rawContent: { en: row.content_en, zh: row.content_zh },
    section: row.section || 'docs',
    visibility: row.visibility || 'public',
    folders: [] as string[],  // populated below
    seo: {
      enabled: row.seo_enabled !== 0,
      title: { en: row.seo_title_en || '', zh: row.seo_title_zh || '' },
      description: { en: row.seo_desc_en || '', zh: row.seo_desc_zh || '' },
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function populateDocFolders(db: D1Database, docs: Record<string, unknown>[]): Promise<void> {
  const { results } = await db.prepare(`SELECT doc_slug, folder_id FROM document_folders`).all<{ doc_slug: string; folder_id: string }>()
  const map = new Map<string, string[]>()
  for (const r of results) {
    if (!map.has(r.doc_slug)) map.set(r.doc_slug, [])
    map.get(r.doc_slug)!.push(r.folder_id)
  }
  for (const doc of docs) {
    (doc as any).folders = map.get(doc.slug as string) || []
  }
}

const DOCS_CACHE_KEY = 'cache:documents'
const DOCS_PUBLIC_CACHE_KEY = 'cache:documents:public'

addRoute('GET', '/api/documents', async (request, env, _params) => {
  const url = new URL(request.url)
  const authenticated = await hasAuth(request, env)
  const visibility = authenticated
    ? url.searchParams.get('visibility')
    : 'public'
  const section = url.searchParams.get('section')
  const canUseCache = !section

  // 1. Try KV cache
  const cacheKey = visibility === 'public' ? DOCS_PUBLIC_CACHE_KEY : DOCS_CACHE_KEY
  const cached = canUseCache ? await env.DATA_KV.get(cacheKey) : null
  if (cached) {
    try { return json(JSON.parse(cached)) } catch { /* fall through */ }
  }

  // 2. Read from D1
  let query = `SELECT * FROM documents`
  const conditions: string[] = []
  const params: unknown[] = []
  if (visibility) {
    conditions.push(`visibility = ?`)
    params.push(visibility)
  }
  if (section) {
    conditions.push(`section = ?`)
    params.push(section)
  }
  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(' AND ')
  }
  query += ` ORDER BY updated_at DESC`

  const { results } = await env.DB.prepare(query).bind(...params).all<DocRow>()
  const rows = results.map(docRowToRecord)
  await populateDocFolders(env.DB, rows)

  // 3. Populate cache
  if (canUseCache) {
    await env.DATA_KV.put(cacheKey, JSON.stringify(rows), { expirationTtl: 300 })
  }

  return json(rows)
})

addRoute('GET', '/api/documents/:slug', async (request, env, params) => {
  const row = await env.DB.prepare(
    `SELECT * FROM documents WHERE slug = ?`
  ).bind(params.slug).first<DocRow>()

  if (!row) return json({ error: 'Document not found' }, 404)

  const authenticated = await hasAuth(request, env)
  if (row.visibility === 'private' && !authenticated) {
    return json({ error: 'Unauthorized' }, 401)
  }

  const docs = [docRowToRecord(row)]
  await populateDocFolders(env.DB, docs)
  return json(docs[0])
})

addRoute('PUT', '/api/documents', async (request, env, _params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const parsed = await parseJsonBody(request, adminDocumentListSchema)
  if (!parsed.ok) return parsed.response
  const data = parsed.data

  for (const doc of data) {
    await env.DB.prepare(
      `INSERT OR REPLACE INTO documents
       (slug, meta, content_en, content_zh, section, visibility, seo_enabled, seo_title_en, seo_title_zh, seo_desc_en, seo_desc_zh, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      doc.slug,
      JSON.stringify(doc.meta),
      doc.rawContent.en,
      doc.rawContent.zh,
      doc.section,
      doc.visibility,
      doc.seo.enabled !== false ? 1 : 0,
      doc.seo.title.en,
      doc.seo.title.zh,
      doc.seo.description.en,
      doc.seo.description.zh,
      doc.createdAt,
      doc.updatedAt,
    ).run()

    // Sync folder associations
    const docFolders = doc.folders
    await env.DB.prepare(`DELETE FROM document_folders WHERE doc_slug = ?`).bind(doc.slug).run()
    for (const fid of docFolders) {
      if (fid) await env.DB.prepare(
        `INSERT OR IGNORE INTO document_folders (doc_slug, folder_id) VALUES (?, ?)`
      ).bind(doc.slug, fid).run()
    }
  }

  const slugs = data.map(d => d.slug).filter(Boolean)
  if (slugs.length > 0) {
    const placeholders = slugs.map(() => '?').join(',')
    await env.DB.prepare(
      `DELETE FROM documents WHERE slug NOT IN (${placeholders})`
    ).bind(...slugs).run()
  } else {
    await env.DB.prepare(`DELETE FROM documents`).run()
  }

  // Invalidate all doc caches
  await env.DATA_KV.delete(DOCS_CACHE_KEY)
  await env.DATA_KV.delete(DOCS_PUBLIC_CACHE_KEY)

  return json({ ok: true, count: data.length })
})

// ── Document Folders (D1: nested tree like Image Hosting) ──────────────

interface DocFolder {
  id: string
  section: string
  name: string
  parent_id: string | null
  created_at: string
}

addRoute('GET', '/api/doc-folders', async (request, env, _params) => {
  const url = new URL(request.url)
  const section = url.searchParams.get('section')
  let query = `SELECT * FROM doc_folders`
  const params: unknown[] = []
  if (section) { query += ` WHERE section = ?`; params.push(section) }
  query += ` ORDER BY name`

  const { results } = await env.DB.prepare(query).bind(...params).all<DocFolder>()
  return json(results.map(r => ({
    id: r.id, section: r.section, name: r.name,
    parentId: r.parent_id, createdAt: r.created_at,
  })))
})

addRoute('PUT', '/api/doc-folders', async (request, env, _params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const parsed = await parseJsonBody(request, docFolderListSchema)
  if (!parsed.ok) return parsed.response
  const data = parsed.data

  const section = new URL(request.url).searchParams.get('section') || 'docs'
  // Delete all folders in this section, re-insert
  await env.DB.prepare(`DELETE FROM doc_folders WHERE section = ?`).bind(section).run()

  for (const f of data) {
    await env.DB.prepare(
      `INSERT INTO doc_folders (id, section, name, parent_id, created_at) VALUES (?, ?, ?, ?, ?)`
    ).bind(f.id, section, f.name, f.parentId || null, f.createdAt).run()
  }
  return json({ ok: true, count: data.length })
})

addRoute('PATCH', '/api/doc-folders/:id', async (request, env, params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const parsed = await parseJsonBody(request, docFolderPatchSchema)
  if (!parsed.ok) return parsed.response
  const patch = parsed.data

  if (patch.name) {
    await env.DB.prepare(`UPDATE doc_folders SET name = ? WHERE id = ?`).bind(patch.name, params.id).run()
  }
  if (patch.parentId !== undefined) {
    await env.DB.prepare(`UPDATE doc_folders SET parent_id = ? WHERE id = ?`).bind(patch.parentId || null, params.id).run()
  }
  return json({ ok: true })
})

addRoute('DELETE', '/api/doc-folders/:id', async (request, env, params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  await env.DB.prepare(`DELETE FROM doc_folders WHERE id = ?`).bind(params.id).run()
  return json({ ok: true })
})

// ── Document-Folder associations ────────────────────────────────────────

addRoute('POST', '/api/documents/:slug/folders', async (request, env, params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const parsed = await parseJsonBody(request, documentFolderPayloadSchema)
  if (!parsed.ok) return parsed.response
  const { folderId } = parsed.data

  await env.DB.prepare(
    `INSERT OR IGNORE INTO document_folders (doc_slug, folder_id) VALUES (?, ?)`
  ).bind(params.slug, folderId).run()

  const { results } = await env.DB.prepare(
    `SELECT folder_id FROM document_folders WHERE doc_slug = ?`
  ).bind(params.slug).all<{ folder_id: string }>()
  return json({ ok: true, folders: results.map(r => r.folder_id) })
})

addRoute('DELETE', '/api/documents/:slug/folders/:folderId', async (request, env, params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr

  await env.DB.prepare(
    `DELETE FROM document_folders WHERE doc_slug = ? AND folder_id = ?`
  ).bind(params.slug, params.folderId).run()

  return json({ ok: true })
})

// ══════════════════════════════════════════════════════════════════════════════
// D1 Image Helpers — replaces KV for image & folder metadata
// ══════════════════════════════════════════════════════════════════════════════

function dbImageRow(row: Record<string, unknown>, folders: string[]): Record<string, unknown> {
  return {
    id: row.id,
    filename: row.filename,
    r2Key: row.r2_key,
    url: `https://api.menggekkd.me/api/images/file/${row.id}`,
    size: row.size,
    width: row.width,
    height: row.height,
    aspectRatio: row.aspect_ratio,
    folders,
    tags: JSON.parse((row.tags as string) || '[]'),
    altEn: row.alt_en || '',
    altZh: row.alt_zh || '',
    descEn: row.desc_en || '',
    descZh: row.desc_zh || '',
    uploadedAt: row.uploaded_at,
    updatedAt: row.updated_at,
  }
}

async function getImageFolders(db: D1Database, imageId: string): Promise<string[]> {
  const { results } = await db.prepare(
    `SELECT folder_name FROM image_folders WHERE image_id = ?`
  ).bind(imageId).all<{ folder_name: string }>()
  return results.map(r => r.folder_name)
}

// ══════════════════════════════════════════════════════════════════════════════
// Image Endpoints (D1 + R2)
// ══════════════════════════════════════════════════════════════════════════════

addRoute('GET', '/api/images', async (_request, env, _params) => {
  const { results } = await env.DB.prepare(
    `SELECT * FROM images ORDER BY uploaded_at DESC`
  ).all()

  const rows = await Promise.all(results.map(async (row: Record<string, unknown>) => {
    const folders = await getImageFolders(env.DB, row.id as string)
    return dbImageRow(row, folders)
  }))

  return json(rows)
})

addRoute('GET', '/api/images/:id', async (_request, env, params) => {
  const row = await env.DB.prepare(
    `SELECT * FROM images WHERE id = ?`
  ).bind(params.id).first<Record<string, unknown>>()

  if (!row) return json({ error: 'Image not found' }, 404)

  const folders = await getImageFolders(env.DB, params.id)
  return json(dbImageRow(row, folders))
})

addRoute('POST', '/api/images/upload', async (request, env, _params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr

  if (!hasSafeBodySize(request, MAX_UPLOAD_FILES * MAX_IMAGE_BYTES + 64 * 1024)) {
    return json({ error: 'Upload too large' }, 413)
  }

  const contentType = request.headers.get('Content-Type') || ''
  if (!contentType.includes('multipart/form-data')) {
    return json({ error: 'Expected multipart/form-data' }, 400)
  }

  const formData = await request.formData()
  const foldersRaw = (formData.get('folders') as string) || '[]'
  let folders: string[] = []
  try {
    folders = parseResponse(imageUploadFoldersSchema, JSON.parse(foldersRaw))
  } catch {
    return json({ error: 'Invalid payload' }, 400)
  }
  const files = formData.getAll('files') as File[]
  let dimensions: Record<string, { width: number; height: number; aspectRatio: number }> = {}
  const dimsRaw = formData.get('dimensions') as string
  if (dimsRaw) {
    try {
      dimensions = parseResponse(imageDimensionsMapSchema, JSON.parse(dimsRaw))
    } catch {
      return json({ error: 'Invalid payload' }, 400)
    }
  }

  if (files.length === 0) return json({ error: 'No files provided' }, 400)
  if (files.length > MAX_UPLOAD_FILES) return json({ error: `Too many files; maximum is ${MAX_UPLOAD_FILES}` }, 400)

  const newRecords: Record<string, unknown>[] = []

  for (const [i, file] of files.entries()) {
    const mime = file.type || ''
    const ext = ALLOWED_IMAGE_TYPES[mime]
    if (!ext) return json({ error: `Unsupported image type: ${mime || 'unknown'}` }, 400)
    if (file.size > MAX_IMAGE_BYTES) return json({ error: `Image exceeds ${MAX_IMAGE_BYTES / 1024 / 1024}MB limit` }, 413)

    const id = crypto.randomUUID()
    const r2Key = `images/${id}.${ext}`
    const dims = dimensions[String(i)] || {}

    await env.IMAGE_R2.put(r2Key, file.stream(), {
      httpMetadata: { contentType: mime },
    })

    await env.DB.prepare(
      `INSERT INTO images (id, filename, r2_key, url, size, width, height, aspect_ratio, uploaded_at)
       VALUES (?, ?, ?, '', ?, ?, ?, ?, datetime('now'))`
    ).bind(
      id, file.name, r2Key,
      file.size,
      dims.width || null, dims.height || null, dims.aspectRatio || null,
    ).run()

    // Insert folder associations
    for (const fn of folders) {
      if (fn) await env.DB.prepare(
        `INSERT OR IGNORE INTO image_folders (image_id, folder_name) VALUES (?, ?)`
      ).bind(id, fn).run()
    }

    newRecords.push({
      id, filename: file.name, r2Key,
      url: `https://api.menggekkd.me/api/images/file/${id}`,
      size: file.size,
      ...(dims.width ? { width: dims.width, height: dims.height, aspectRatio: dims.aspectRatio } : {}),
      uploadedAt: new Date().toISOString(),
      folders,
    })
  }

  return json({ ok: true, images: newRecords, count: newRecords.length })
})

// ── Image serving (public) ───────────────────────────────────────────────

addRoute('GET', '/api/images/file/:id', async (_request, env, params) => {
  const row = await env.DB.prepare(
    `SELECT r2_key, id FROM images WHERE id = ?`
  ).bind(params.id).first<{ r2_key: string }>()

  if (!row) return json({ error: 'Image not found' }, 404)

  const object = await env.IMAGE_R2.get(row.r2_key)
  if (!object) return json({ error: 'Image file not found' }, 404)

  return new Response(object.body, {
    headers: {
      'Content-Type': object.httpMetadata?.contentType || 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'ETag': object.httpEtag || '',
    },
  })
})

// ── Delete ───────────────────────────────────────────────────────────────

addRoute('DELETE', '/api/images/:id', async (request, env, params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr

  const row = await env.DB.prepare(
    `SELECT r2_key FROM images WHERE id = ?`
  ).bind(params.id).first<{ r2_key: string }>()

  if (!row) return json({ error: 'Image not found' }, 404)

  if (row.r2_key) await env.IMAGE_R2.delete(row.r2_key)
  await env.DB.prepare(`DELETE FROM images WHERE id = ?`).bind(params.id).run()

  return json({ ok: true })
})

// ── Update metadata ──────────────────────────────────────────────────────

addRoute('PATCH', '/api/images/:id', async (request, env, params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr

  const parsed = await parseJsonBody(request, imagePatchSchema)
  if (!parsed.ok) return parsed.response
  const patch = parsed.data

  // Build dynamic SET clause
  const fields: string[] = []
  const values: unknown[] = []
  const map: Partial<Record<keyof ImagePatch, string>> = {
    filename: 'filename', size: 'size',
    width: 'width', height: 'height', aspectRatio: 'aspect_ratio',
    uploadedAt: 'uploaded_at',
    altEn: 'alt_en', altZh: 'alt_zh',
    descEn: 'desc_en', descZh: 'desc_zh',
  }

  for (const [key, col] of Object.entries(map) as [keyof ImagePatch, string][]) {
    if (key in patch) {
      fields.push(`${col} = ?`)
      values.push(patch[key])
    }
  }

  // Handle folders: replace all associations
  if ('folders' in patch && Array.isArray(patch.folders)) {
    await env.DB.prepare(`DELETE FROM image_folders WHERE image_id = ?`).bind(params.id).run()
    for (const fn of patch.folders) {
      if (fn) await env.DB.prepare(
        `INSERT OR IGNORE INTO image_folders (image_id, folder_name) VALUES (?, ?)`
      ).bind(params.id, fn).run()
    }
  }

  // Handle LocalizedString objects: { alt: { en, zh } } → alt_en / alt_zh
  if (patch.alt && typeof patch.alt === 'object') {
    if ('en' in patch.alt) {
      fields.push('alt_en = ?')
      values.push(patch.alt.en || '')
    }
    if ('zh' in patch.alt) {
      fields.push('alt_zh = ?')
      values.push(patch.alt.zh || '')
    }
  }
  if (patch.description && typeof patch.description === 'object') {
    if ('en' in patch.description) {
      fields.push('desc_en = ?')
      values.push(patch.description.en || '')
    }
    if ('zh' in patch.description) {
      fields.push('desc_zh = ?')
      values.push(patch.description.zh || '')
    }
  }

  if ('tags' in patch) {
    fields.push('tags = ?')
    values.push(JSON.stringify(patch.tags || []))
  }

  if (fields.length === 0) return json({ error: 'No valid fields' }, 400)

  fields.push("updated_at = datetime('now')")
  values.push(params.id)

  await env.DB.prepare(
    `UPDATE images SET ${fields.join(', ')} WHERE id = ?`
  ).bind(...values).run()

  return json({ ok: true })
})

// ── Add/remove image from individual folders ───────────────────────────

addRoute('POST', '/api/images/:id/folders', async (request, env, params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const parsed = await parseJsonBody(request, imageFolderPayloadSchema)
  if (!parsed.ok) return parsed.response
  const { folderName } = parsed.data

  await env.DB.prepare(
    `INSERT OR IGNORE INTO image_folders (image_id, folder_name) VALUES (?, ?)`
  ).bind(params.id, folderName).run()

  const folders = await getImageFolders(env.DB, params.id)
  return json({ ok: true, folders })
})

addRoute('DELETE', '/api/images/:id/folders/:folderName', async (request, env, params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr

  await env.DB.prepare(
    `DELETE FROM image_folders WHERE image_id = ? AND folder_name = ?`
  ).bind(params.id, params.folderName).run()

  const folders = await getImageFolders(env.DB, params.id)
  return json({ ok: true, folders })
})

// ── Folder Endpoints (D1) ────────────────────────────────────────────────

addRoute('GET', '/api/image-folders', async (_request, env, _params) => {
  const { results } = await env.DB.prepare(
    `SELECT id, name, parent_id, created_at FROM folders ORDER BY name`
  ).all()

  return json(results.map((r: Record<string, unknown>) => ({
    id: r.id,
    name: r.name,
    parentId: r.parent_id,
    createdAt: r.created_at,
  })))
})

addRoute('PUT', '/api/image-folders', async (request, env, _params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr

  const parsed = await parseJsonBody(request, imageFolderListSchema)
  if (!parsed.ok) return parsed.response
  const data = parsed.data

  // Full replacement: delete all, re-insert
  await env.DB.prepare(`DELETE FROM folders`).run()

  for (const folder of data) {
    await env.DB.prepare(
      `INSERT INTO folders (id, name, parent_id, created_at) VALUES (?, ?, ?, ?)`
    ).bind(folder.id, folder.name, folder.parentId || null, folder.createdAt).run()
  }

  return json({ ok: true, count: data.length })
})

// ── Rename / update folder ──────────────────────────────────────────────

addRoute('PATCH', '/api/image-folders/:id', async (request, env, params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const parsed = await parseJsonBody(request, imageFolderPatchSchema)
  if (!parsed.ok) return parsed.response
  const patch = parsed.data

  if (patch.name) {
    const old = await env.DB.prepare(`SELECT name FROM folders WHERE id = ?`).bind(params.id).first<{ name: string }>()
    if (old?.name && old.name !== patch.name) {
      await env.DB.prepare(`UPDATE image_folders SET folder_name = ? WHERE folder_name = ?`).bind(patch.name, old.name).run()
      await env.DB.prepare(`UPDATE folders SET name = ? WHERE id = ?`).bind(patch.name, params.id).run()
    }
  }
  if (patch.parentId !== undefined) {
    await env.DB.prepare(`UPDATE folders SET parent_id = ? WHERE id = ?`).bind(patch.parentId || null, params.id).run()
  }
  return json({ ok: true })
})

// ── Stats (public) ─────────────────────────────────────────────────────────

addRoute('GET', '/stats', async (_request, env, _params) => {
  const img = await env.DB.prepare(`SELECT COUNT(*) as c, COALESCE(SUM(size),0) as s FROM images`).first<{ c: number; s: number }>()
  return json({
    imageCount: img?.c || 0,
    contentCount: 0,
    assetCount: 0,
    totalStorageBytes: img?.s || 0,
  })
})

addRoute('GET', '/api/stats', async (_request, env, _params) => {
  const img = await env.DB.prepare(`SELECT COUNT(*) as c, COALESCE(SUM(size),0) as s FROM images`).first<{ c: number; s: number }>()
  return json({
    imageCount: img?.c || 0,
    contentCount: 0,
    assetCount: 0,
    totalStorageBytes: img?.s || 0,
  })
})

// ══════════════════════════════════════════════════════════════════════════════
// Main handler
// ══════════════════════════════════════════════════════════════════════════════

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const method = request.method

    // CORS preflight
    if (method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(request.headers.get('Origin')),
      })
    }

    // Route matching with URLPattern
    for (const route of routes) {
      if (route.method !== method) continue
      const match = route.pattern.exec(url)
      if (match) {
        const params: Record<string, string> = {}
        for (const [key, value] of Object.entries(match.pathname.groups)) {
          if (value) params[key] = value
        }
        const res = await route.handler(request, env, params)
        const headers = new Headers(res.headers)
        for (const [k, v] of Object.entries(corsHeaders(request.headers.get('Origin')))) {
          headers.set(k, v)
        }
        return new Response(res.body, { status: res.status, statusText: res.statusText, headers })
      }
    }

    return json({ error: 'Not found' }, 404, corsHeaders(request.headers.get('Origin')))
  },
}

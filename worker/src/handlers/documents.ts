import {
  adminDocumentSchema,
  adminDocumentListSchema,
  docFolderListSchema,
  docFolderPatchSchema,
  documentFolderPayloadSchema,
  type AdminDocument,
} from '../../../src/shared/contracts/index.ts'
import { hasAuth, requireAuth } from '../auth/requireAuth.ts'
import { json, parseJsonBody } from '../http/json.ts'
import type { Router } from '../router.ts'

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

interface DocFolder {
  id: string
  section: string
  name: string
  parent_id: string | null
  created_at: string
}

const DOCS_LEGACY_CACHE_KEY = 'cache:documents'
const DOCS_PUBLIC_CACHE_KEY = 'cache:documents:public'
const DOCS_ALL_CACHE_KEY = 'cache:documents:all'
const DOCS_PRIVATE_CACHE_KEY = 'cache:documents:private'
const DOCS_UNLISTED_CACHE_KEY = 'cache:documents:unlisted'
const DOCS_LIST_CACHE_KEYS = [
  DOCS_LEGACY_CACHE_KEY,
  DOCS_PUBLIC_CACHE_KEY,
  DOCS_ALL_CACHE_KEY,
  DOCS_PRIVATE_CACHE_KEY,
  DOCS_UNLISTED_CACHE_KEY,
]
type D1Statement = ReturnType<D1Database['prepare']>

async function invalidateDocumentListCaches(env: { DATA_KV: KVNamespace }): Promise<void> {
  await Promise.all(DOCS_LIST_CACHE_KEYS.map(key => env.DATA_KV.delete(key)))
}

function documentListCacheKey(visibility: string | null): string {
  if (visibility === 'public') return DOCS_PUBLIC_CACHE_KEY
  if (visibility === 'private') return DOCS_PRIVATE_CACHE_KEY
  if (visibility === 'unlisted') return DOCS_UNLISTED_CACHE_KEY
  return DOCS_ALL_CACHE_KEY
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
    folders: [] as string[],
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
    (doc as { folders: string[] }).folders = map.get(doc.slug as string) || []
  }
}

function buildDocumentUpsertStatements(db: D1Database, doc: AdminDocument): D1Statement[] {
  const statements: D1Statement[] = []

  statements.push(db.prepare(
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
  ))

  statements.push(db.prepare(`DELETE FROM document_folders WHERE doc_slug = ?`).bind(doc.slug))
  for (const fid of doc.folders) {
    if (fid) {
      statements.push(db.prepare(
        `INSERT OR IGNORE INTO document_folders (doc_slug, folder_id) VALUES (?, ?)`
      ).bind(doc.slug, fid))
    }
  }

  return statements
}

function buildDocumentDeleteStatements(db: D1Database, slug: string): D1Statement[] {
  return [
    db.prepare(`DELETE FROM document_folders WHERE doc_slug = ?`).bind(slug),
    db.prepare(`DELETE FROM documents WHERE slug = ?`).bind(slug),
  ]
}

function buildDocumentReplacementStatements(db: D1Database, data: AdminDocument[]): D1Statement[] {
  const statements: D1Statement[] = []

  for (const doc of data) {
    statements.push(...buildDocumentUpsertStatements(db, doc))
  }

  const slugs = data.map(d => d.slug).filter(Boolean)
  if (slugs.length > 0) {
    const placeholders = slugs.map(() => '?').join(',')
    statements.push(db.prepare(
      `DELETE FROM documents WHERE slug NOT IN (${placeholders})`
    ).bind(...slugs))
  } else {
    statements.push(db.prepare(`DELETE FROM documents`))
  }

  return statements
}

function buildDocFolderReplacementStatements(db: D1Database, section: string, data: DocFolder[]): D1Statement[] {
  return [
    db.prepare(`DELETE FROM doc_folders WHERE section = ?`).bind(section),
    ...data.map(folder => db.prepare(
      `INSERT INTO doc_folders (id, section, name, parent_id, created_at) VALUES (?, ?, ?, ?, ?)`
    ).bind(folder.id, section, folder.name, folder.parent_id || null, folder.created_at)),
  ]
}

export function registerDocumentRoutes(router: Router): void {
  router.addRoute('GET', '/api/documents', async (request, env, _params) => {
    const url = new URL(request.url)
    const authenticated = await hasAuth(request, env)
    const visibility = authenticated
      ? url.searchParams.get('visibility')
      : 'public'
    const section = url.searchParams.get('section')
    const canUseCache = !section

    const cacheKey = documentListCacheKey(visibility)
    const cached = canUseCache ? await env.DATA_KV.get(cacheKey) : null
    if (cached) {
      try { return json(JSON.parse(cached)) } catch { /* fall through */ }
    }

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

    if (canUseCache) {
      await env.DATA_KV.put(cacheKey, JSON.stringify(rows), { expirationTtl: 300 })
    }

    return json(rows)
  })

  router.addRoute('GET', '/api/documents/:slug', async (request, env, params) => {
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

  router.addRoute('PUT', '/api/documents/:slug', async (request, env, params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr
    const parsed = await parseJsonBody(request, adminDocumentSchema)
    if (!parsed.ok) return parsed.response
    const doc = parsed.data
    if (doc.slug !== params.slug) {
      return json({ error: 'Document slug mismatch' }, 400)
    }

    await env.DB.batch(buildDocumentUpsertStatements(env.DB, doc))
    await invalidateDocumentListCaches(env)

    return json({ ok: true, count: 1 })
  })

  router.addRoute('PUT', '/api/documents', async (request, env, _params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr
    const parsed = await parseJsonBody(request, adminDocumentListSchema)
    if (!parsed.ok) return parsed.response
    const data = parsed.data

    await env.DB.batch(buildDocumentReplacementStatements(env.DB, data))

    await invalidateDocumentListCaches(env)

    return json({ ok: true, count: data.length })
  })

  router.addRoute('DELETE', '/api/documents/:slug', async (request, env, params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr

    await env.DB.batch(buildDocumentDeleteStatements(env.DB, params.slug))
    await invalidateDocumentListCaches(env)

    return json({ ok: true, count: 1 })
  })

  router.addRoute('GET', '/api/doc-folders', async (request, env, _params) => {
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

  router.addRoute('PUT', '/api/doc-folders', async (request, env, _params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr
    const parsed = await parseJsonBody(request, docFolderListSchema)
    if (!parsed.ok) return parsed.response
    const data = parsed.data

    const section = new URL(request.url).searchParams.get('section') || 'docs'
    await env.DB.batch(buildDocFolderReplacementStatements(env.DB, section, data.map(folder => ({
      id: folder.id,
      section,
      name: folder.name,
      parent_id: folder.parentId,
      created_at: folder.createdAt,
    }))))
    return json({ ok: true, count: data.length })
  })

  router.addRoute('PATCH', '/api/doc-folders/:id', async (request, env, params) => {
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

  router.addRoute('DELETE', '/api/doc-folders/:id', async (request, env, params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr
    await env.DB.prepare(`DELETE FROM doc_folders WHERE id = ?`).bind(params.id).run()
    return json({ ok: true })
  })

  router.addRoute('POST', '/api/documents/:slug/folders', async (request, env, params) => {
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

  router.addRoute('DELETE', '/api/documents/:slug/folders/:folderId', async (request, env, params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr

    await env.DB.prepare(
      `DELETE FROM document_folders WHERE doc_slug = ? AND folder_id = ?`
    ).bind(params.slug, params.folderId).run()

    return json({ ok: true })
  })
}

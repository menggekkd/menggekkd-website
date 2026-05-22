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

interface Env {
  DATA_KV: KVNamespace
  IMAGE_R2: R2Bucket
  ADMIN_PASSWORD_HASH: string
  JWT_SECRET: string
}

// ══════════════════════════════════════════════════════════════════════════════
// CORS
// ══════════════════════════════════════════════════════════════════════════════

const ALLOWED_ORIGINS = [
  'https://menggekkd.me',
  'https://admin.menggekkd.me',
]

function corsHeaders(origin: string | null): HeadersInit {
  const allowOrigin = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0]
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET,PUT,POST,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization,Content-Type',
    'Access-Control-Max-Age': '86400',
  }
}

function json(data: unknown, status = 200, extraHeaders: HeadersInit = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders },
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

function extractToken(request: Request): string | null {
  const auth = request.headers.get('Authorization')
  if (!auth?.startsWith('Bearer ')) return null
  return auth.slice(7)
}

async function requireAuth(request: Request, env: Env): Promise<Response | null> {
  const token = extractToken(request)
  if (!token || !(await verifyToken(token, env.JWT_SECRET))) {
    return json({ error: 'Unauthorized' }, 401)
  }
  return null // auth passed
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
  const { password } = await request.json().catch(() => ({}))
  if (!password) return json({ error: 'Password required' }, 400)

  const encoder = new TextEncoder()
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(password))
  const hashHex = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('')

  if (hashHex !== env.ADMIN_PASSWORD_HASH) {
    return json({ error: 'Invalid password' }, 401)
  }

  const token = await createToken(env.JWT_SECRET)
  return json({ token })
})

// ── Artworks (GET public, PUT protected) ──────────────────────────────────

addRoute('GET', '/api/artworks', async (_request, env, _params) => {
  const data = await kvGetList(env.DATA_KV, KV_KEYS.artworks)
  return json(data)
})

addRoute('PUT', '/api/artworks', async (request, env, _params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const data = await request.json().catch(() => null)
  if (!Array.isArray(data)) return json({ error: 'Expected array' }, 400)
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
  const data = await request.json().catch(() => null)
  if (!Array.isArray(data)) return json({ error: 'Expected array' }, 400)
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
  const data = await request.json().catch(() => null)
  if (!Array.isArray(data)) return json({ error: 'Expected array' }, 400)
  await kvPutList(env.DATA_KV, KV_KEYS.workProcesses, data)
  return json({ ok: true, count: data.length })
})

// ── Documents (GET public, PUT protected) ─────────────────────────────────

addRoute('GET', '/api/documents', async (_request, env, _params) => {
  const data = await kvGetList(env.DATA_KV, KV_KEYS.documents)
  return json(data)
})

addRoute('PUT', '/api/documents', async (request, env, _params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const data = await request.json().catch(() => null)
  if (!Array.isArray(data)) return json({ error: 'Expected array' }, 400)
  await kvPutList(env.DATA_KV, KV_KEYS.documents, data)
  return json({ ok: true, count: data.length })
})

// ══════════════════════════════════════════════════════════════════════════════
// Image KV keys
// ══════════════════════════════════════════════════════════════════════════════

const KV_IMAGES = 'data:images'
const KV_FOLDERS = 'data:imageFolders'

// ══════════════════════════════════════════════════════════════════════════════
// Image record type (duplicated from api.ts to keep Worker self-contained)
// ══════════════════════════════════════════════════════════════════════════════

interface ImageFolder {
  id: string
  name: string
  parentId: string | null
  createdAt: string
}

// ── Image Endpoints ──────────────────────────────────────────────────────

addRoute('GET', '/api/images', async (_request, env, _params) => {
  const data = await kvGetList(env.DATA_KV, KV_IMAGES)
  return json(data)
})

addRoute('POST', '/api/images/upload', async (request, env, _params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr

  const contentType = request.headers.get('Content-Type') || ''
  if (!contentType.includes('multipart/form-data')) {
    return json({ error: 'Expected multipart/form-data' }, 400)
  }

  const formData = await request.formData()
  const folder = (formData.get('folder') as string) || ''
  const files = formData.getAll('files') as File[]
  // Parse per-file dimensions sent by client (Worker can't run Image())
  let dimensions: Record<string, { width: number; height: number; aspectRatio: number }> = {}
  const dimsRaw = formData.get('dimensions') as string
  if (dimsRaw) {
    try { dimensions = JSON.parse(dimsRaw) } catch { /* ignore parse error */ }
  }

  if (files.length === 0) return json({ error: 'No files provided' }, 400)

  const existing = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_IMAGES)
  const newRecords: Record<string, unknown>[] = []

  for (const [i, file] of files.entries()) {
    const id = crypto.randomUUID()
    const ext = file.name.includes('.') ? file.name.split('.').pop() || 'webp' : 'webp'
    const r2Key = `images/${id}.${ext}`
    const mime = file.type || 'image/webp'

    await env.IMAGE_R2.put(r2Key, file.stream(), {
      httpMetadata: { contentType: mime },
    })

    const url = `https://api.menggekkd.me/api/images/file/${id}`
    const dims = dimensions[String(i)]

    newRecords.push({
      id,
      filename: file.name,
      r2Key,
      url,
      size: file.size,
      ...(dims ? { width: dims.width, height: dims.height, aspectRatio: dims.aspectRatio } : {}),
      uploadedAt: new Date().toISOString(),
      folder: folder || undefined,
    })
  }

  const updated = [...existing, ...newRecords]
  await kvPutList(env.DATA_KV, KV_IMAGES, updated)

  return json({ ok: true, images: newRecords, count: newRecords.length })
})

// ── Image serving (public, no auth) ──────────────────────────────────────

addRoute('GET', '/api/images/file/:id', async (_request, env, params) => {
  const images = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_IMAGES)
  const img = images.find((r: Record<string, unknown>) => r.id === params.id)
  if (!img) return json({ error: 'Image not found' }, 404)

  const r2Key = img.r2Key as string
  if (!r2Key) return json({ error: 'Image data missing' }, 500)

  const object = await env.IMAGE_R2.get(r2Key)
  if (!object) return json({ error: 'Image file not found' }, 404)

  return new Response(object.body, {
    headers: {
      'Content-Type': object.httpMetadata?.contentType || 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'ETag': object.httpEtag || '',
    },
  })
})

// ── Delete (R2 + KV) ─────────────────────────────────────────────────────

addRoute('DELETE', '/api/images/:id', async (request, env, params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr

  const id = params.id
  const existing = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_IMAGES)
  const img = existing.find((r: Record<string, unknown>) => r.id === id)

  if (!img) return json({ error: 'Image not found' }, 404)

  // Delete from R2
  const r2Key = img.r2Key as string
  if (r2Key) await env.IMAGE_R2.delete(r2Key)

  // Remove from KV metadata
  const filtered = existing.filter((r: Record<string, unknown>) => r.id !== id)
  await kvPutList(env.DATA_KV, KV_IMAGES, filtered)

  return json({ ok: true })
})

addRoute('PATCH', '/api/images/:id', async (request, env, params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr

  const patch = await request.json().catch(() => null)
  if (!patch || typeof patch !== 'object') return json({ error: 'Invalid patch' }, 400)

  const id = params.id
  const existing = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_IMAGES)
  const idx = existing.findIndex((r: Record<string, unknown>) => r.id === id)

  if (idx < 0) return json({ error: 'Image not found' }, 404)

  existing[idx] = { ...existing[idx], ...patch }
  await kvPutList(env.DATA_KV, KV_IMAGES, existing)
  return json({ ok: true, image: existing[idx] })
})

// ── Image Folders ────────────────────────────────────────────────────────

addRoute('GET', '/api/image-folders', async (_request, env, _params) => {
  const data = await kvGetList<ImageFolder>(env.DATA_KV, KV_FOLDERS)
  return json(data)
})

addRoute('PUT', '/api/image-folders', async (request, env, _params) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const data = await request.json().catch(() => null)
  if (!Array.isArray(data)) return json({ error: 'Expected array' }, 400)
  await kvPutList(env.DATA_KV, KV_FOLDERS, data)
  return json({ ok: true, count: data.length })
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

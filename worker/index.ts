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

type Handler = (request: Request, env: Env) => Promise<Response>

const routes: Map<string, Handler> = new Map()

function addRoute(method: string, path: string, handler: Handler): void {
  routes.set(`${method}:${path}`, handler)
}

// ── Auth ──────────────────────────────────────────────────────────────────

addRoute('POST', '/api/auth/login', async (request, env) => {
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

addRoute('GET', '/api/artworks', async (_request, env) => {
  const data = await kvGetList(env.DATA_KV, KV_KEYS.artworks)
  return json(data)
})

addRoute('PUT', '/api/artworks', async (request, env) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const data = await request.json().catch(() => null)
  if (!Array.isArray(data)) return json({ error: 'Expected array' }, 400)
  await kvPutList(env.DATA_KV, KV_KEYS.artworks, data)
  return json({ ok: true, count: data.length })
})

// ── Embeds (GET public, PUT protected) ────────────────────────────────────

addRoute('GET', '/api/embeds', async (_request, env) => {
  const data = await kvGetList(env.DATA_KV, KV_KEYS.embeds)
  return json(data)
})

addRoute('PUT', '/api/embeds', async (request, env) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const data = await request.json().catch(() => null)
  if (!Array.isArray(data)) return json({ error: 'Expected array' }, 400)
  await kvPutList(env.DATA_KV, KV_KEYS.embeds, data)
  return json({ ok: true, count: data.length })
})

// ── Work Processes (GET public, PUT protected) ────────────────────────────

addRoute('GET', '/api/work-processes', async (_request, env) => {
  const data = await kvGetList(env.DATA_KV, KV_KEYS.workProcesses)
  return json(data)
})

addRoute('PUT', '/api/work-processes', async (request, env) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const data = await request.json().catch(() => null)
  if (!Array.isArray(data)) return json({ error: 'Expected array' }, 400)
  await kvPutList(env.DATA_KV, KV_KEYS.workProcesses, data)
  return json({ ok: true, count: data.length })
})

// ── Documents (GET public, PUT protected) ─────────────────────────────────

addRoute('GET', '/api/documents', async (_request, env) => {
  const data = await kvGetList(env.DATA_KV, KV_KEYS.documents)
  return json(data)
})

addRoute('PUT', '/api/documents', async (request, env) => {
  const authErr = await requireAuth(request, env)
  if (authErr) return authErr
  const data = await request.json().catch(() => null)
  if (!Array.isArray(data)) return json({ error: 'Expected array' }, 400)
  await kvPutList(env.DATA_KV, KV_KEYS.documents, data)
  return json({ ok: true, count: data.length })
})

// ══════════════════════════════════════════════════════════════════════════════
// Main handler
// ══════════════════════════════════════════════════════════════════════════════

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const method = request.method
    const path = url.pathname

    // CORS preflight
    if (method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(request.headers.get('Origin')),
      })
    }

    // Route matching
    const key = `${method}:${path}`
    const handler = routes.get(key)
    if (handler) {
      const res = await handler(request, env)
      const headers = new Headers(res.headers)
      for (const [k, v] of Object.entries(corsHeaders(request.headers.get('Origin')))) {
        headers.set(k, v)
      }
      return new Response(res.body, { status: res.status, statusText: res.statusText, headers })
    }

    return json({ error: 'Not found' }, 404, corsHeaders(request.headers.get('Origin')))
  },
}

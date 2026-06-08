/**
 * Cloudflare Worker — Admin API
 * ─────────────────────────────────────────────────────────────────────────────
 * Deploy with: npx wrangler deploy
 *
 * Free tier limits:
 *   - 100,000 requests/day
 *   - 1,000 requests/min
 *   - 10ms CPU time per request
 *
 * Endpoints:
 *   POST /auth/login        — Authenticate and get JWT
 *   GET  /images            — List images (from R2)
 *   POST /images/upload     — Upload images to R2
 *   DELETE /images/:id      — Delete image from R2
 *   GET  /content           — List content (from KV)
 *   GET  /content/:slug     — Get single content
 *   PUT  /content/:slug     — Save/update content
 *   DELETE /content/:slug   — Delete content
 *   GET  /assets            — List assets (from KV)
 *   PUT  /assets/:name      — Save/update asset
 *   DELETE /assets/:name    — Delete asset
 *   GET  /stats             — Get aggregate stats
 */

// ══════════════════════════════════════════════════════════════════════════════
// Configuration
// ══════════════════════════════════════════════════════════════════════════════

const TOKEN_TTL_SECONDS = 86400

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

interface ImageRecord {
  id: string
  filename: string
  url: string
  thumbnailUrl?: string
  size: number
  uploadedAt: string
  category?: string
}

interface ContentRecord {
  id: string
  slug: string
  title: string
  body: string
  updatedAt: string
  category: 'page' | 'document' | 'block'
}

interface AssetRecord {
  id: string
  name: string
  type: 'image' | 'video' | 'model' | 'other'
  url: string
  meta: Record<string, string>
  updatedAt: string
}

interface Env {
  // KV Namespaces (create in Cloudflare Dashboard)
  ADMIN_KV: KVNamespace   // Stores content, assets, image metadata
  // R2 Bucket (create in Cloudflare Dashboard)
  ADMIN_R2: R2Bucket      // Stores uploaded images
  // Secrets (set via: wrangler secret put ADMIN_JWT_SECRET)
  ADMIN_JWT_SECRET?: string
  ADMIN_PASSWORD_HASH?: string
}

// ══════════════════════════════════════════════════════════════════════════════
// CORS & Auth Helpers
// ══════════════════════════════════════════════════════════════════════════════

function corsHeaders(origin: string = '*'): HeadersInit {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  }
}

function json(data: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders() },
  })
}

function error(message: string, status: number = 400): Response {
  return json({ message }, status)
}

async function verifyAuth(request: Request, env: Env): Promise<boolean> {
  if (!env.ADMIN_JWT_SECRET) return false

  const authHeader = request.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) return false
  const token = authHeader.slice(7)

  return verifyToken(token, env.ADMIN_JWT_SECRET)
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

async function createToken(secret: string): Promise<string> {
  const payload = JSON.stringify({
    sub: 'admin',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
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
    if (!payloadB64 || !sigHex || !/^[a-f0-9]+$/i.test(sigHex) || sigHex.length % 2 !== 0) return false
    const payload = atob(payloadB64)
    const { exp } = JSON.parse(payload)
    if (typeof exp !== 'number' || Date.now() / 1000 > exp) return false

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

// ══════════════════════════════════════════════════════════════════════════════
// Router
// ══════════════════════════════════════════════════════════════════════════════

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const path = url.pathname
    const method = request.method

    // CORS preflight
    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() })
    }

    // ── Auth (no auth required) ────────────────────────────────────────────
    if (path === '/auth/login' && method === 'POST') {
      return handleLogin(request, env)
    }

    // ── Protected routes ──────────────────────────────────────────────────
    if (!await verifyAuth(request, env)) {
      return error('Unauthorized', 401)
    }

    // Images
    if (path === '/images' && method === 'GET')        return handleListImages(env)
    if (path === '/images/upload' && method === 'POST') return handleUploadImages(request, env)
    if (path.startsWith('/images/') && method === 'DELETE') {
      const id = path.split('/')[2]
      return handleDeleteImage(id, env)
    }

    // Content
    if (path === '/content' && method === 'GET')       return handleListContent(env)
    if (path.startsWith('/content/') && method === 'GET') {
      const slug = path.split('/')[2]
      return handleGetContent(slug, env)
    }
    if (path.startsWith('/content/') && method === 'PUT') {
      const slug = path.split('/')[2]
      return handleSaveContent(slug, request, env)
    }
    if (path.startsWith('/content/') && method === 'DELETE') {
      const slug = path.split('/')[2]
      return handleDeleteContent(slug, env)
    }

    // Assets
    if (path === '/assets' && method === 'GET')        return handleListAssets(env)
    if (path.startsWith('/assets/') && method === 'PUT') {
      const name = path.split('/')[2]
      return handleSaveAsset(name, request, env)
    }
    if (path.startsWith('/assets/') && method === 'DELETE') {
      const name = path.split('/')[2]
      return handleDeleteAsset(name, env)
    }

    // Stats
    if (path === '/stats' && method === 'GET')         return handleStats(env)

    return error('Not Found', 404)
  },
}

// ══════════════════════════════════════════════════════════════════════════════
// Auth Handler
// ══════════════════════════════════════════════════════════════════════════════

async function handleLogin(request: Request, env: Env): Promise<Response> {
  if (!env.ADMIN_PASSWORD_HASH || !env.ADMIN_JWT_SECRET) {
    return error('Admin secrets are not configured', 500)
  }

  const body = await request.json().catch(() => ({})) as { password?: string }
  const password = body.password || ''

  // Hash the provided password
  const encoder = new TextEncoder()
  const data = encoder.encode(password)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')

  const actual = encoder.encode(hashHex)
  const expected = encoder.encode(env.ADMIN_PASSWORD_HASH)

  if (!bytesEqual(actual, expected)) {
    return error('Invalid password', 401)
  }

  const token = await createToken(env.ADMIN_JWT_SECRET)

  return json({ token })
}

// ══════════════════════════════════════════════════════════════════════════════
// Image Handlers (R2)
// ══════════════════════════════════════════════════════════════════════════════

async function handleListImages(env: Env): Promise<Response> {
  // Image metadata stored in KV, actual files in R2
  const data = await env.ADMIN_KV.get('images:list', 'json') as ImageRecord[] | null
  return json(data || [])
}

async function handleUploadImages(request: Request, env: Env): Promise<Response> {
  const formData = await request.formData()
  const fileEntries: unknown[] = formData.getAll('files')
  const files = fileEntries.filter((entry): entry is File => entry instanceof File)
  const records: ImageRecord[] = []

  for (const file of files) {
    const id = crypto.randomUUID()
    const key = `images/${id}/${file.name}`

    await env.ADMIN_R2.put(key, file.stream(), {
      httpMetadata: { contentType: file.type },
    })

    records.push({
      id,
      filename: file.name,
      url: `/r2/${key}`,  // You need a custom domain or Worker route for R2 public access
      size: file.size,
      uploadedAt: new Date().toISOString(),
    })
  }

  // Update KV list
  const existing = (await env.ADMIN_KV.get('images:list', 'json') as ImageRecord[]) || []
  const updated = [...records, ...existing]
  await env.ADMIN_KV.put('images:list', JSON.stringify(updated))

  return json(records, 201)
}

async function handleDeleteImage(id: string, env: Env): Promise<Response> {
  const existing = (await env.ADMIN_KV.get('images:list', 'json') as ImageRecord[]) || []
  const record = existing.find(i => i.id === id)
  if (!record) return error('Image not found', 404)

  // Delete from R2
  const key = `images/${id}/${record.filename}`
  await env.ADMIN_R2.delete(key)

  // Update KV
  const updated = existing.filter(i => i.id !== id)
  await env.ADMIN_KV.put('images:list', JSON.stringify(updated))

  return json({ success: true })
}

// ══════════════════════════════════════════════════════════════════════════════
// Content Handlers (KV)
// ══════════════════════════════════════════════════════════════════════════════

async function handleListContent(env: Env): Promise<Response> {
  const data = await env.ADMIN_KV.get('content:list', 'json') as ContentRecord[] | null
  return json(data || [])
}

async function handleGetContent(slug: string, env: Env): Promise<Response> {
  const data = await env.ADMIN_KV.get(`content:${slug}`, 'json') as ContentRecord | null
  if (!data) return error('Content not found', 404)
  return json(data)
}

async function handleSaveContent(slug: string, request: Request, env: Env): Promise<Response> {
  const body = await request.json() as Partial<ContentRecord>
  const existing = (await env.ADMIN_KV.get(`content:${slug}`, 'json') as ContentRecord | null) || {} as Partial<ContentRecord>

  const record: ContentRecord = {
    id: body.id || existing.id || crypto.randomUUID(),
    slug,
    title: body.title || existing.title || slug,
    body: body.body || existing.body || '',
    updatedAt: new Date().toISOString(),
    category: body.category || existing.category || 'page',
  }

  await env.ADMIN_KV.put(`content:${slug}`, JSON.stringify(record))

  // Update list
  const list = (await env.ADMIN_KV.get('content:list', 'json') as ContentRecord[]) || []
  const idx = list.findIndex(c => c.slug === slug)
  if (idx >= 0) list[idx] = record
  else list.push(record)
  await env.ADMIN_KV.put('content:list', JSON.stringify(list))

  return json(record)
}

async function handleDeleteContent(slug: string, env: Env): Promise<Response> {
  await env.ADMIN_KV.delete(`content:${slug}`)

  const list = (await env.ADMIN_KV.get('content:list', 'json') as ContentRecord[]) || []
  const updated = list.filter(c => c.slug !== slug)
  await env.ADMIN_KV.put('content:list', JSON.stringify(updated))

  return json({ success: true })
}

// ══════════════════════════════════════════════════════════════════════════════
// Asset Handlers (KV)
// ══════════════════════════════════════════════════════════════════════════════

async function handleListAssets(env: Env): Promise<Response> {
  const data = await env.ADMIN_KV.get('assets:list', 'json') as AssetRecord[] | null
  return json(data || [])
}

async function handleSaveAsset(name: string, request: Request, env: Env): Promise<Response> {
  const body = await request.json() as Partial<AssetRecord>
  const existing = (await env.ADMIN_KV.get(`asset:${name}`, 'json') as AssetRecord | null) || {} as Partial<AssetRecord>

  const record: AssetRecord = {
    id: body.id || existing.id || crypto.randomUUID(),
    name,
    type: body.type || existing.type || 'other',
    url: body.url || existing.url || '',
    meta: body.meta || existing.meta || {},
    updatedAt: new Date().toISOString(),
  }

  await env.ADMIN_KV.put(`asset:${name}`, JSON.stringify(record))

  const list = (await env.ADMIN_KV.get('assets:list', 'json') as AssetRecord[]) || []
  const idx = list.findIndex(a => a.name === name)
  if (idx >= 0) list[idx] = record
  else list.push(record)
  await env.ADMIN_KV.put('assets:list', JSON.stringify(list))

  return json(record)
}

async function handleDeleteAsset(name: string, env: Env): Promise<Response> {
  await env.ADMIN_KV.delete(`asset:${name}`)

  const list = (await env.ADMIN_KV.get('assets:list', 'json') as AssetRecord[]) || []
  const updated = list.filter(a => a.name !== name)
  await env.ADMIN_KV.put('assets:list', JSON.stringify(updated))

  return json({ success: true })
}

// ══════════════════════════════════════════════════════════════════════════════
// Stats Handler
// ══════════════════════════════════════════════════════════════════════════════

async function handleStats(env: Env): Promise<Response> {
  const images = (await env.ADMIN_KV.get('images:list', 'json') as ImageRecord[]) || []
  const content = (await env.ADMIN_KV.get('content:list', 'json') as ContentRecord[]) || []
  const assets = (await env.ADMIN_KV.get('assets:list', 'json') as AssetRecord[]) || []

  const totalBytes = images.reduce((sum, i) => sum + i.size, 0)

  return json({
    imageCount: images.length,
    contentCount: content.length,
    assetCount: assets.length,
    totalStorageBytes: totalBytes,
  })
}

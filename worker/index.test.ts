// @vitest-environment node

import { describe, expect, it } from 'vitest'
import worker from './index.ts'

interface MockRow {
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

const rows: MockRow[] = [
  makeDoc('public-doc', 'public'),
  makeDoc('private-doc', 'private'),
]
const JWT_SECRET = 'test-secret'

function makeDoc(slug: string, visibility: string): MockRow {
  return {
    slug,
    meta: '{}',
    content_en: '',
    content_zh: '',
    section: 'docs',
    visibility,
    seo_enabled: 1,
    seo_title_en: '',
    seo_title_zh: '',
    seo_desc_en: '',
    seo_desc_zh: '',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  }
}

function createEnv() {
  return {
    DATA_KV: {
      async get() { return null },
      async put() {},
      async delete() {},
    },
    IMAGE_R2: {},
    DB: {
      prepare(sql: string) {
        const state = { sql, bindings: [] as unknown[] }
        return {
          bind(...values: unknown[]) {
            state.bindings = values
            return this
          },
          async all() {
            if (state.sql.includes('document_folders')) return { results: [] }
            let results = [...rows]
            if (state.sql.includes('visibility = ?')) {
              results = results.filter(row => row.visibility === state.bindings[0])
            }
            return { results }
          },
          async first() {
            if (state.sql.includes('documents WHERE slug = ?')) {
              return rows.find(row => row.slug === state.bindings[0]) || null
            }
            return null
          },
          async run() {
            return {}
          },
        }
      },
    },
    ADMIN_PASSWORD_HASH: 'unused',
    JWT_SECRET,
  }
}

async function createToken(): Promise<string> {
  const payload = JSON.stringify({
    sub: 'admin',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 60,
  })
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(JWT_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payload))
  const sigHex = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('')
  return `${btoa(payload)}.${sigHex}`
}

async function fetchJson(path: string, init?: RequestInit, env = createEnv()) {
  const response = await worker.fetch(new Request(`https://api.menggekkd.me${path}`, init), env as never)
  return {
    response,
    body: await response.json() as unknown,
  }
}

describe('document visibility API', () => {
  it('returns only public documents to unauthenticated list callers', async () => {
    const { response, body } = await fetchJson('/api/documents')

    expect(response.status).toBe(200)
    expect(body).toMatchObject([{ slug: 'public-doc', visibility: 'public' }])
    expect(JSON.stringify(body)).not.toContain('private-doc')
  })

  it('blocks unauthenticated direct access to private documents', async () => {
    const { response, body } = await fetchJson('/api/documents/private-doc')

    expect(response.status).toBe(401)
    expect(body).toEqual({ error: 'Unauthorized' })
  })

  it('allows unauthenticated direct access to unlisted-style public-link documents', async () => {
    const { response, body } = await fetchJson('/api/documents/public-doc')

    expect(response.status).toBe(200)
    expect(body).toMatchObject({ slug: 'public-doc', visibility: 'public' })
  })
})

describe('image upload validation', () => {
  it('rejects authenticated non-image uploads before writing to R2', async () => {
    const token = await createToken()
    const form = new FormData()
    form.append('files', new File(['not an image'], 'note.txt', { type: 'text/plain' }))
    let putCalled = false
    const env = {
      ...createEnv(),
      IMAGE_R2: {
        async put() {
          putCalled = true
        },
      },
    }

    const { response, body } = await fetchJson('/api/images/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    }, env)

    expect(response.status).toBe(400)
    expect(body).toEqual({ error: 'Unsupported image type: text/plain' })
    expect(putCalled).toBe(false)
  })
})

describe('Worker contract validation', () => {
  it('allows localhost admin origins through CORS preflight', async () => {
    const response = await worker.fetch(new Request('http://localhost:8787/api/stats', {
      method: 'OPTIONS',
      headers: { Origin: 'http://127.0.0.1:5174' },
    }), createEnv() as never)

    expect(response.status).toBe(204)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('http://127.0.0.1:5174')
  })

  it('accepts the local dev token only on local Worker requests', async () => {
    let putCalled = false
    const baseEnv = createEnv()
    const env = {
      ...baseEnv,
      DATA_KV: {
        ...baseEnv.DATA_KV,
        async get() { return null },
        async put() {
          putCalled = true
        },
      },
    }
    const init = {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer dev-local-admin',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([]),
    }

    const localResponse = await worker.fetch(new Request('http://localhost:8787/api/artworks', init), env as never)
    expect(localResponse.status).toBe(200)
    expect(await localResponse.json()).toEqual({ ok: true, count: 0 })
    expect(putCalled).toBe(true)

    putCalled = false
    const remoteResponse = await worker.fetch(new Request('https://api.menggekkd.me/api/artworks', init), env as never)
    expect(remoteResponse.status).toBe(401)
    expect(await remoteResponse.json()).toEqual({ error: 'Unauthorized' })
    expect(putCalled).toBe(false)
  })

  it('rejects cookie-only auth for state-changing requests', async () => {
    const token = await createToken()
    let putCalled = false
    const baseEnv = createEnv()
    const env = {
      ...baseEnv,
      DATA_KV: {
        ...baseEnv.DATA_KV,
        async get() { return null },
        async put() {
          putCalled = true
        },
      },
    }

    const { response, body } = await fetchJson('/api/content/hello', {
      method: 'PUT',
      headers: {
        Cookie: `admin_token=${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title: 'Hello', body: 'World' }),
    }, env)

    expect(response.status).toBe(401)
    expect(body).toEqual({ error: 'Unauthorized' })
    expect(putCalled).toBe(false)
  })

  it('rejects invalid artwork replacement payloads before writing KV', async () => {
    const token = await createToken()
    let putCalled = false
    const baseEnv = createEnv()
    const env = {
      ...baseEnv,
      DATA_KV: {
        ...baseEnv.DATA_KV,
        async put() {
          putCalled = true
        },
      },
    }

    const { response, body } = await fetchJson('/api/artworks', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([{ id: 'bad', category: 'unknown' }]),
    }, env)

    expect(response.status).toBe(400)
    expect(body).toEqual({ error: 'Invalid payload' })
    expect(putCalled).toBe(false)
  })

  it('writes document replacements through a D1 batch before clearing caches', async () => {
    const token = await createToken()
    const dbEvents: string[] = []
    const cacheEvents: string[] = []
    const env = {
      ...createEnv(),
      DATA_KV: {
        async get() { return null },
        async put() {},
        async delete(key: string) {
          cacheEvents.push(`delete:${key}`)
        },
      },
      DB: {
        prepare(sql: string) {
          const statement = {
            sql,
            bindings: [] as unknown[],
            bind(...values: unknown[]) {
              this.bindings = values
              return this
            },
            async all() { return { results: [] } },
            async first() { return null },
            async run() {
              dbEvents.push(`run:${sql}`)
              return {}
            },
          }
          return statement
        },
        async batch(statements: Array<{ sql: string }>) {
          dbEvents.push(`batch:${statements.length}`)
          return statements.map(() => ({}))
        },
      },
    }

    const { response, body } = await fetchJson('/api/documents', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([{
        slug: 'handoff',
        meta: { title: 'Handoff' },
        rawContent: { en: 'English body', zh: '中文內容' },
        section: 'docs',
        visibility: 'public',
        folders: ['root-guides'],
        seo: {
          enabled: true,
          title: { en: 'Handoff', zh: '交接' },
          description: { en: 'Handoff note', zh: '交接說明' },
        },
        createdAt: '2026-06-10T00:00:00.000Z',
        updatedAt: '2026-06-10T00:00:00.000Z',
      }]),
    }, env)

    expect(response.status).toBe(200)
    expect(body).toEqual({ ok: true, count: 1 })
    expect(dbEvents).toEqual(['batch:4'])
    expect(cacheEvents).toEqual([
      'delete:cache:documents',
      'delete:cache:documents:public',
    ])
  })
})

import { error, json } from '../http'
import type { ContentRecord, Env } from '../types'

export async function handleListContent(env: Env): Promise<Response> {
  const data = await env.ADMIN_KV.get('content:list', 'json') as ContentRecord[] | null
  return json(data || [])
}

export async function handleGetContent(slug: string, env: Env): Promise<Response> {
  const data = await env.ADMIN_KV.get(`content:${slug}`, 'json') as ContentRecord | null
  if (!data) return error('Content not found', 404)
  return json(data)
}

export async function handleSaveContent(slug: string, request: Request, env: Env): Promise<Response> {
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

export async function handleDeleteContent(slug: string, env: Env): Promise<Response> {
  await env.ADMIN_KV.delete(`content:${slug}`)

  const list = (await env.ADMIN_KV.get('content:list', 'json') as ContentRecord[]) || []
  const updated = list.filter(c => c.slug !== slug)
  await env.ADMIN_KV.put('content:list', JSON.stringify(updated))

  return json({ success: true })
}

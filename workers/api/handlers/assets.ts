import { json } from '../http'
import type { AssetRecord, Env } from '../types'

export async function handleListAssets(env: Env): Promise<Response> {
  const data = await env.ADMIN_KV.get('assets:list', 'json') as AssetRecord[] | null
  return json(data || [])
}

export async function handleSaveAsset(name: string, request: Request, env: Env): Promise<Response> {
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

export async function handleDeleteAsset(name: string, env: Env): Promise<Response> {
  await env.ADMIN_KV.delete(`asset:${name}`)

  const list = (await env.ADMIN_KV.get('assets:list', 'json') as AssetRecord[]) || []
  const updated = list.filter(a => a.name !== name)
  await env.ADMIN_KV.put('assets:list', JSON.stringify(updated))

  return json({ success: true })
}

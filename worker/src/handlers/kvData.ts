import {
  artworkListSchema,
  assetUpsertSchema,
  contentUpsertSchema,
  embedItemListSchema,
  workProcessListSchema,
} from '../../../src/shared/contracts/index.ts'
import { requireAuth } from '../auth/requireAuth.ts'
import { KV_KEYS } from '../constants.ts'
import { json, parseJsonBody } from '../http/json.ts'
import type { Router } from '../router.ts'
import { kvGetList, kvPutList } from '../storage/kv.ts'

export function registerKvDataRoutes(router: Router): void {
  router.addRoute('GET', '/api/artworks', async (_request, env, _params) => {
    const data = await kvGetList(env.DATA_KV, KV_KEYS.artworks)
    return json(data)
  })

  router.addRoute('PUT', '/api/artworks', async (request, env, _params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr
    const parsed = await parseJsonBody(request, artworkListSchema)
    if (!parsed.ok) return parsed.response
    const data = parsed.data
    await kvPutList(env.DATA_KV, KV_KEYS.artworks, data)
    return json({ ok: true, count: data.length })
  })

  router.addRoute('GET', '/api/embeds', async (_request, env, _params) => {
    const data = await kvGetList(env.DATA_KV, KV_KEYS.embeds)
    return json(data)
  })

  router.addRoute('PUT', '/api/embeds', async (request, env, _params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr
    const parsed = await parseJsonBody(request, embedItemListSchema)
    if (!parsed.ok) return parsed.response
    const data = parsed.data
    await kvPutList(env.DATA_KV, KV_KEYS.embeds, data)
    return json({ ok: true, count: data.length })
  })

  router.addRoute('GET', '/api/work-processes', async (_request, env, _params) => {
    const data = await kvGetList(env.DATA_KV, KV_KEYS.workProcesses)
    return json(data)
  })

  router.addRoute('PUT', '/api/work-processes', async (request, env, _params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr
    const parsed = await parseJsonBody(request, workProcessListSchema)
    if (!parsed.ok) return parsed.response
    const data = parsed.data
    await kvPutList(env.DATA_KV, KV_KEYS.workProcesses, data)
    return json({ ok: true, count: data.length })
  })

  router.addRoute('GET', '/api/content', async (_request, env, _params) => {
    const data = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_KEYS.content)
    return json(data)
  })

  router.addRoute('GET', '/api/content/:slug', async (_request, env, params) => {
    const data = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_KEYS.content)
    const record = data.find(item => item.slug === params.slug)
    if (!record) return json({ error: 'Content not found' }, 404)
    return json(record)
  })

  router.addRoute('PUT', '/api/content/:slug', async (request, env, params) => {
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

  router.addRoute('DELETE', '/api/content/:slug', async (request, env, params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr
    const data = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_KEYS.content)
    await kvPutList(env.DATA_KV, KV_KEYS.content, data.filter(item => item.slug !== params.slug))
    return json({ ok: true })
  })

  router.addRoute('GET', '/api/assets', async (_request, env, _params) => {
    const data = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_KEYS.assets)
    return json(data)
  })

  router.addRoute('PUT', '/api/assets/:name', async (request, env, params) => {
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

  router.addRoute('DELETE', '/api/assets/:name', async (request, env, params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr
    const data = await kvGetList<Record<string, unknown>>(env.DATA_KV, KV_KEYS.assets)
    await kvPutList(env.DATA_KV, KV_KEYS.assets, data.filter(item => item.name !== params.name))
    return json({ ok: true })
  })
}

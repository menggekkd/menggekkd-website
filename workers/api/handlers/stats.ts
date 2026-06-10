import { json } from '../http'
import type { AssetRecord, ContentRecord, Env, ImageRecord } from '../types'

export async function handleStats(env: Env): Promise<Response> {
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

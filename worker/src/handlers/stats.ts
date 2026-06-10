import { json } from '../http/json.ts'
import type { Router } from '../router.ts'

async function statsResponse(db: D1Database): Promise<Response> {
  const img = await db.prepare(`SELECT COUNT(*) as c, COALESCE(SUM(size),0) as s FROM images`).first<{ c: number; s: number }>()
  return json({
    imageCount: img?.c || 0,
    contentCount: 0,
    assetCount: 0,
    totalStorageBytes: img?.s || 0,
  })
}

export function registerStatsRoutes(router: Router): void {
  router.addRoute('GET', '/stats', async (_request, env, _params) => {
    return statsResponse(env.DB)
  })

  router.addRoute('GET', '/api/stats', async (_request, env, _params) => {
    return statsResponse(env.DB)
  })
}

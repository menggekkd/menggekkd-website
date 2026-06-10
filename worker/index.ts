/**
 * Cloudflare Worker — menggekkd Data API
 * ─────────────────────────────────────────────────────────────────────────────
 * Serves as the shared data layer between menggekkd.me (main site) and
 * admin.menggekkd.me (admin panel). All data is persisted in KV/D1/R2.
 */

import { registerAuthRoutes } from './src/handlers/auth.ts'
import { registerDocumentRoutes } from './src/handlers/documents.ts'
import { registerImageFolderRoutes } from './src/handlers/imageFolders.ts'
import { registerImageRoutes } from './src/handlers/images.ts'
import { registerKvDataRoutes } from './src/handlers/kvData.ts'
import { registerStatsRoutes } from './src/handlers/stats.ts'
import { corsHeaders } from './src/http/cors.ts'
import { json } from './src/http/json.ts'
import { createRouter } from './src/router.ts'
import type { Env } from './src/types.ts'

const router = createRouter()

registerAuthRoutes(router)
registerKvDataRoutes(router)
registerDocumentRoutes(router)
registerImageRoutes(router)
registerImageFolderRoutes(router)
registerStatsRoutes(router)

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const method = request.method

    if (method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(request.headers.get('Origin')),
      })
    }

    const res = await router.match(request, env)
    if (res) {
      const headers = new Headers(res.headers)
      for (const [k, v] of Object.entries(corsHeaders(request.headers.get('Origin')))) {
        headers.set(k, v)
      }
      return new Response(res.body, { status: res.status, statusText: res.statusText, headers })
    }

    return json({ error: 'Not found' }, 404, corsHeaders(request.headers.get('Origin')))
  },
}

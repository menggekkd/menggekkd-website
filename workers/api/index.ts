/**
 * LEGACY Cloudflare Worker — Admin API
 * ─────────────────────────────────────────────────────────────────────────────
 * Kept only for historical context and the legacy auth regression test.
 * Do not deploy this for the current site; use worker/ via npm run worker:deploy.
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

import { handleLogin, verifyAuth } from './auth'
import { corsHeaders, error } from './http'
import {
  handleDeleteAsset,
  handleListAssets,
  handleSaveAsset,
} from './handlers/assets'
import {
  handleDeleteContent,
  handleGetContent,
  handleListContent,
  handleSaveContent,
} from './handlers/content'
import {
  handleDeleteImage,
  handleListImages,
  handleUploadImages,
} from './handlers/images'
import { handleStats } from './handlers/stats'
import type { Env } from './types'

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const path = url.pathname
    const method = request.method

    // CORS preflight
    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() })
    }

    // Auth (no auth required)
    if (path === '/auth/login' && method === 'POST') {
      return handleLogin(request, env)
    }

    // Protected routes
    if (!await verifyAuth(request, env)) {
      return error('Unauthorized', 401)
    }

    // Images
    if (path === '/images' && method === 'GET') return handleListImages(env)
    if (path === '/images/upload' && method === 'POST') return handleUploadImages(request, env)
    if (path.startsWith('/images/') && method === 'DELETE') {
      const id = path.split('/')[2]
      return handleDeleteImage(id, env)
    }

    // Content
    if (path === '/content' && method === 'GET') return handleListContent(env)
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
    if (path === '/assets' && method === 'GET') return handleListAssets(env)
    if (path.startsWith('/assets/') && method === 'PUT') {
      const name = path.split('/')[2]
      return handleSaveAsset(name, request, env)
    }
    if (path.startsWith('/assets/') && method === 'DELETE') {
      const name = path.split('/')[2]
      return handleDeleteAsset(name, env)
    }

    // Stats
    if (path === '/stats' && method === 'GET') return handleStats(env)

    return error('Not Found', 404)
  },
}

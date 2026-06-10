import {
  imageFolderListSchema,
  imageFolderPatchSchema,
} from '../../../src/shared/contracts/index.ts'
import { requireAuth } from '../auth/requireAuth.ts'
import { json, parseJsonBody } from '../http/json.ts'
import type { Router } from '../router.ts'

type D1Statement = ReturnType<D1Database['prepare']>

function normalizedFolderName(name: string): string {
  return name.trim().toLowerCase()
}

function hasDuplicateFolderNames(data: Array<{ name: string }>): boolean {
  const seen = new Set<string>()
  for (const folder of data) {
    const name = normalizedFolderName(folder.name)
    if (!name || seen.has(name)) return true
    seen.add(name)
  }
  return false
}

function buildImageFolderReplacementStatements(
  db: D1Database,
  data: Array<{ id: string; name: string; parentId: string | null; createdAt: string }>,
): D1Statement[] {
  return [
    db.prepare(`DELETE FROM folders`),
    ...data.map(folder => db.prepare(
      `INSERT INTO folders (id, name, parent_id, created_at) VALUES (?, ?, ?, ?)`
    ).bind(folder.id, folder.name.trim(), folder.parentId || null, folder.createdAt)),
  ]
}

export function registerImageFolderRoutes(router: Router): void {
  router.addRoute('GET', '/api/image-folders', async (_request, env, _params) => {
    const { results } = await env.DB.prepare(
      `SELECT id, name, parent_id, created_at FROM folders ORDER BY name`
    ).all()

    return json(results.map((r: Record<string, unknown>) => ({
      id: r.id,
      name: r.name,
      parentId: r.parent_id,
      createdAt: r.created_at,
    })))
  })

  router.addRoute('PUT', '/api/image-folders', async (request, env, _params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr

    const parsed = await parseJsonBody(request, imageFolderListSchema)
    if (!parsed.ok) return parsed.response
    const data = parsed.data
    if (hasDuplicateFolderNames(data)) return json({ error: 'Duplicate folder name' }, 400)

    await env.DB.batch(buildImageFolderReplacementStatements(env.DB, data))

    return json({ ok: true, count: data.length })
  })

  router.addRoute('PATCH', '/api/image-folders/:id', async (request, env, params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr
    const parsed = await parseJsonBody(request, imageFolderPatchSchema)
    if (!parsed.ok) return parsed.response
    const patch = parsed.data

    if (patch.name) {
      const existing = await env.DB.prepare(
        `SELECT id FROM folders WHERE lower(name) = lower(?) AND id <> ?`
      ).bind(patch.name.trim(), params.id).first<{ id: string }>()
      if (existing) return json({ error: 'Duplicate folder name' }, 400)

      const old = await env.DB.prepare(`SELECT name FROM folders WHERE id = ?`).bind(params.id).first<{ name: string }>()
      if (old?.name && old.name !== patch.name) {
        const trimmed = patch.name.trim()
        await env.DB.prepare(`UPDATE image_folders SET folder_name = ? WHERE folder_name = ?`).bind(trimmed, old.name).run()
        await env.DB.prepare(`UPDATE folders SET name = ? WHERE id = ?`).bind(trimmed, params.id).run()
      }
    }
    if (patch.parentId !== undefined) {
      await env.DB.prepare(`UPDATE folders SET parent_id = ? WHERE id = ?`).bind(patch.parentId || null, params.id).run()
    }
    return json({ ok: true })
  })
}

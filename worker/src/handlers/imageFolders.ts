import {
  imageFolderListSchema,
  imageFolderPatchSchema,
} from '../../../src/shared/contracts/index.ts'
import { requireAuth } from '../auth/requireAuth.ts'
import { json, parseJsonBody } from '../http/json.ts'
import type { Router } from '../router.ts'

type D1Statement = ReturnType<D1Database['prepare']>

function buildImageFolderReplacementStatements(
  db: D1Database,
  data: Array<{ id: string; name: string; parentId: string | null; createdAt: string }>,
): D1Statement[] {
  return [
    db.prepare(`DELETE FROM folders`),
    ...data.map(folder => db.prepare(
      `INSERT INTO folders (id, name, parent_id, created_at) VALUES (?, ?, ?, ?)`
    ).bind(folder.id, folder.name, folder.parentId || null, folder.createdAt)),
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
      const old = await env.DB.prepare(`SELECT name FROM folders WHERE id = ?`).bind(params.id).first<{ name: string }>()
      if (old?.name && old.name !== patch.name) {
        await env.DB.prepare(`UPDATE image_folders SET folder_name = ? WHERE folder_name = ?`).bind(patch.name, old.name).run()
        await env.DB.prepare(`UPDATE folders SET name = ? WHERE id = ?`).bind(patch.name, params.id).run()
      }
    }
    if (patch.parentId !== undefined) {
      await env.DB.prepare(`UPDATE folders SET parent_id = ? WHERE id = ?`).bind(patch.parentId || null, params.id).run()
    }
    return json({ ok: true })
  })
}

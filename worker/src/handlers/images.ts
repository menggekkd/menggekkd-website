import {
  imageDimensionsMapSchema,
  imageFolderPayloadSchema,
  imagePatchSchema,
  imageUploadFoldersSchema,
  parseResponse,
  type ImagePatch,
} from '../../../src/shared/contracts/index.ts'
import { requireAuth } from '../auth/requireAuth.ts'
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_UPLOAD_FILES } from '../constants.ts'
import { hasSafeBodySize, json, parseJsonBody } from '../http/json.ts'
import type { Router } from '../router.ts'
import { dbImageRow, getImageFolders } from './imageHelpers.ts'

export function registerImageRoutes(router: Router): void {
  router.addRoute('GET', '/api/images', async (_request, env, _params) => {
    const { results } = await env.DB.prepare(
      `SELECT * FROM images ORDER BY uploaded_at DESC`
    ).all()

    const rows = await Promise.all(results.map(async (row: Record<string, unknown>) => {
      const folders = await getImageFolders(env.DB, row.id as string)
      return dbImageRow(row, folders)
    }))

    return json(rows)
  })

  router.addRoute('GET', '/api/images/:id', async (_request, env, params) => {
    const row = await env.DB.prepare(
      `SELECT * FROM images WHERE id = ?`
    ).bind(params.id).first<Record<string, unknown>>()

    if (!row) return json({ error: 'Image not found' }, 404)

    const folders = await getImageFolders(env.DB, params.id)
    return json(dbImageRow(row, folders))
  })

  router.addRoute('POST', '/api/images/upload', async (request, env, _params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr

    if (!hasSafeBodySize(request, MAX_UPLOAD_FILES * MAX_IMAGE_BYTES + 64 * 1024)) {
      return json({ error: 'Upload too large' }, 413)
    }

    const contentType = request.headers.get('Content-Type') || ''
    if (!contentType.includes('multipart/form-data')) {
      return json({ error: 'Expected multipart/form-data' }, 400)
    }

    const formData = await request.formData()
    const foldersRaw = (formData.get('folders') as string) || '[]'
    let folders: string[] = []
    try {
      folders = parseResponse(imageUploadFoldersSchema, JSON.parse(foldersRaw))
    } catch {
      return json({ error: 'Invalid payload' }, 400)
    }
    const files = formData.getAll('files') as File[]
    let dimensions: Record<string, { width: number; height: number; aspectRatio: number }> = {}
    const dimsRaw = formData.get('dimensions') as string
    if (dimsRaw) {
      try {
        dimensions = parseResponse(imageDimensionsMapSchema, JSON.parse(dimsRaw))
      } catch {
        return json({ error: 'Invalid payload' }, 400)
      }
    }

    if (files.length === 0) return json({ error: 'No files provided' }, 400)
    if (files.length > MAX_UPLOAD_FILES) return json({ error: `Too many files; maximum is ${MAX_UPLOAD_FILES}` }, 400)

    const newRecords: Record<string, unknown>[] = []

    for (const [i, file] of files.entries()) {
      const mime = file.type || ''
      const ext = ALLOWED_IMAGE_TYPES[mime]
      if (!ext) return json({ error: `Unsupported image type: ${mime || 'unknown'}` }, 400)
      if (file.size > MAX_IMAGE_BYTES) return json({ error: `Image exceeds ${MAX_IMAGE_BYTES / 1024 / 1024}MB limit` }, 413)

      const id = crypto.randomUUID()
      const r2Key = `images/${id}.${ext}`
      const dims = dimensions[String(i)] || {}

      await env.IMAGE_R2.put(r2Key, file.stream(), {
        httpMetadata: { contentType: mime },
      })

      await env.DB.prepare(
        `INSERT INTO images (id, filename, r2_key, url, size, width, height, aspect_ratio, uploaded_at)
         VALUES (?, ?, ?, '', ?, ?, ?, ?, datetime('now'))`
      ).bind(
        id, file.name, r2Key,
        file.size,
        dims.width || null, dims.height || null, dims.aspectRatio || null,
      ).run()

      for (const fn of folders) {
        if (fn) await env.DB.prepare(
          `INSERT OR IGNORE INTO image_folders (image_id, folder_name) VALUES (?, ?)`
        ).bind(id, fn).run()
      }

      newRecords.push({
        id, filename: file.name, r2Key,
        url: `https://api.menggekkd.me/api/images/file/${id}`,
        size: file.size,
        ...(dims.width ? { width: dims.width, height: dims.height, aspectRatio: dims.aspectRatio } : {}),
        uploadedAt: new Date().toISOString(),
        folders,
      })
    }

    return json({ ok: true, images: newRecords, count: newRecords.length })
  })

  router.addRoute('GET', '/api/images/file/:id', async (_request, env, params) => {
    const row = await env.DB.prepare(
      `SELECT r2_key, id FROM images WHERE id = ?`
    ).bind(params.id).first<{ r2_key: string }>()

    if (!row) return json({ error: 'Image not found' }, 404)

    const object = await env.IMAGE_R2.get(row.r2_key)
    if (!object) return json({ error: 'Image file not found' }, 404)

    return new Response(object.body, {
      headers: {
        'Content-Type': object.httpMetadata?.contentType || 'image/webp',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'ETag': object.httpEtag || '',
      },
    })
  })

  router.addRoute('DELETE', '/api/images/:id', async (request, env, params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr

    const row = await env.DB.prepare(
      `SELECT r2_key FROM images WHERE id = ?`
    ).bind(params.id).first<{ r2_key: string }>()

    if (!row) return json({ error: 'Image not found' }, 404)

    if (row.r2_key) await env.IMAGE_R2.delete(row.r2_key)
    await env.DB.prepare(`DELETE FROM images WHERE id = ?`).bind(params.id).run()

    return json({ ok: true })
  })

  router.addRoute('PATCH', '/api/images/:id', async (request, env, params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr

    const parsed = await parseJsonBody(request, imagePatchSchema)
    if (!parsed.ok) return parsed.response
    const patch = parsed.data

    const fields: string[] = []
    const values: unknown[] = []
    const map: Partial<Record<keyof ImagePatch, string>> = {
      filename: 'filename', size: 'size',
      width: 'width', height: 'height', aspectRatio: 'aspect_ratio',
      uploadedAt: 'uploaded_at',
      altEn: 'alt_en', altZh: 'alt_zh',
      descEn: 'desc_en', descZh: 'desc_zh',
    }

    for (const [key, col] of Object.entries(map) as [keyof ImagePatch, string][]) {
      if (key in patch) {
        fields.push(`${col} = ?`)
        values.push(patch[key])
      }
    }

    if ('folders' in patch && Array.isArray(patch.folders)) {
      await env.DB.prepare(`DELETE FROM image_folders WHERE image_id = ?`).bind(params.id).run()
      for (const fn of patch.folders) {
        if (fn) await env.DB.prepare(
          `INSERT OR IGNORE INTO image_folders (image_id, folder_name) VALUES (?, ?)`
        ).bind(params.id, fn).run()
      }
    }

    if (patch.alt && typeof patch.alt === 'object') {
      if ('en' in patch.alt) {
        fields.push('alt_en = ?')
        values.push(patch.alt.en || '')
      }
      if ('zh' in patch.alt) {
        fields.push('alt_zh = ?')
        values.push(patch.alt.zh || '')
      }
    }
    if (patch.description && typeof patch.description === 'object') {
      if ('en' in patch.description) {
        fields.push('desc_en = ?')
        values.push(patch.description.en || '')
      }
      if ('zh' in patch.description) {
        fields.push('desc_zh = ?')
        values.push(patch.description.zh || '')
      }
    }

    if ('tags' in patch) {
      fields.push('tags = ?')
      values.push(JSON.stringify(patch.tags || []))
    }

    if (fields.length === 0) return json({ error: 'No valid fields' }, 400)

    fields.push("updated_at = datetime('now')")
    values.push(params.id)

    await env.DB.prepare(
      `UPDATE images SET ${fields.join(', ')} WHERE id = ?`
    ).bind(...values).run()

    return json({ ok: true })
  })

  router.addRoute('POST', '/api/images/:id/folders', async (request, env, params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr
    const parsed = await parseJsonBody(request, imageFolderPayloadSchema)
    if (!parsed.ok) return parsed.response
    const { folderName } = parsed.data

    await env.DB.prepare(
      `INSERT OR IGNORE INTO image_folders (image_id, folder_name) VALUES (?, ?)`
    ).bind(params.id, folderName).run()

    const folders = await getImageFolders(env.DB, params.id)
    return json({ ok: true, folders })
  })

  router.addRoute('DELETE', '/api/images/:id/folders/:folderName', async (request, env, params) => {
    const authErr = await requireAuth(request, env)
    if (authErr) return authErr

    await env.DB.prepare(
      `DELETE FROM image_folders WHERE image_id = ? AND folder_name = ?`
    ).bind(params.id, params.folderName).run()

    const folders = await getImageFolders(env.DB, params.id)
    return json({ ok: true, folders })
  })
}

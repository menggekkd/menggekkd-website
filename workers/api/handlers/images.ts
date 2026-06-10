import { error, json } from '../http'
import type { Env, ImageRecord } from '../types'

export async function handleListImages(env: Env): Promise<Response> {
  // Image metadata stored in KV, actual files in R2
  const data = await env.ADMIN_KV.get('images:list', 'json') as ImageRecord[] | null
  return json(data || [])
}

export async function handleUploadImages(request: Request, env: Env): Promise<Response> {
  const formData = await request.formData()
  const fileEntries: unknown[] = formData.getAll('files')
  const files = fileEntries.filter((entry): entry is File => entry instanceof File)
  const records: ImageRecord[] = []

  for (const file of files) {
    const id = crypto.randomUUID()
    const key = `images/${id}/${file.name}`

    await env.ADMIN_R2.put(key, file.stream(), {
      httpMetadata: { contentType: file.type },
    })

    records.push({
      id,
      filename: file.name,
      url: `/r2/${key}`,  // You need a custom domain or Worker route for R2 public access
      size: file.size,
      uploadedAt: new Date().toISOString(),
    })
  }

  // Update KV list
  const existing = (await env.ADMIN_KV.get('images:list', 'json') as ImageRecord[]) || []
  const updated = [...records, ...existing]
  await env.ADMIN_KV.put('images:list', JSON.stringify(updated))

  return json(records, 201)
}

export async function handleDeleteImage(id: string, env: Env): Promise<Response> {
  const existing = (await env.ADMIN_KV.get('images:list', 'json') as ImageRecord[]) || []
  const record = existing.find(i => i.id === id)
  if (!record) return error('Image not found', 404)

  // Delete from R2
  const key = `images/${id}/${record.filename}`
  await env.ADMIN_R2.delete(key)

  // Update KV
  const updated = existing.filter(i => i.id !== id)
  await env.ADMIN_KV.put('images:list', JSON.stringify(updated))

  return json({ success: true })
}

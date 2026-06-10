export function dbImageRow(row: Record<string, unknown>, folders: string[]): Record<string, unknown> {
  return {
    id: row.id,
    filename: row.filename,
    r2Key: row.r2_key,
    url: `https://api.menggekkd.me/api/images/file/${row.id}`,
    size: row.size,
    width: row.width,
    height: row.height,
    aspectRatio: row.aspect_ratio,
    folders,
    tags: JSON.parse((row.tags as string) || '[]'),
    altEn: row.alt_en || '',
    altZh: row.alt_zh || '',
    descEn: row.desc_en || '',
    descZh: row.desc_zh || '',
    uploadedAt: row.uploaded_at,
    updatedAt: row.updated_at,
  }
}

export async function getImageFolders(db: D1Database, imageId: string): Promise<string[]> {
  const { results } = await db.prepare(
    `SELECT folder_name FROM image_folders WHERE image_id = ?`
  ).bind(imageId).all<{ folder_name: string }>()
  return results.map(r => r.folder_name)
}

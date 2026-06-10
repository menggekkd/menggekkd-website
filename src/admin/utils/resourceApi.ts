import { apiRequest } from '../../shared/api/httpClient.ts'
import {
  assetRecordSchema,
  contentRecordSchema,
  imageRecordSchema,
  okResponseSchema,
  parseAdminStats,
  parseAssetRecordList,
  parseContentRecordList,
  parseImageRecordList,
  parseImageUploadResponse,
  parseResponse,
  type AdminStats,
  type AssetRecord,
  type ContentRecord,
  type ImageRecord,
} from '../../shared/contracts/index.ts'

export async function listImages(): Promise<ImageRecord[]> {
  return apiRequest({ method: 'GET', path: '/api/images', parser: parseImageRecordList })
}

export async function uploadImages(files: FileList | File[]): Promise<ImageRecord[]> {
  const formData = new FormData()
  const fileArray = Array.from(files)
  fileArray.forEach(f => formData.append('files', f))
  const data = await apiRequest({ method: 'POST', path: '/api/images/upload', body: formData, parser: parseImageUploadResponse })
  return data.images
}

export async function deleteImage(id: string): Promise<void> {
  await apiRequest({ method: 'DELETE', path: `/api/images/${id}`, parser: input => parseResponse(okResponseSchema, input) })
}

export async function getImageUrl(id: string): Promise<string> {
  const rec = await apiRequest({ method: 'GET', path: `/api/images/${id}`, parser: input => parseResponse(imageRecordSchema, input) })
  return rec.url
}

export async function listContent(): Promise<ContentRecord[]> {
  return apiRequest({ method: 'GET', path: '/api/content', parser: parseContentRecordList })
}

export async function getContent(slug: string): Promise<ContentRecord> {
  return apiRequest({ method: 'GET', path: `/api/content/${slug}`, parser: input => parseResponse(contentRecordSchema, input) })
}

export async function saveContent(record: Partial<ContentRecord> & { slug: string }): Promise<ContentRecord> {
  return apiRequest({ method: 'PUT', path: `/api/content/${record.slug}`, body: record, parser: input => parseResponse(contentRecordSchema, input) })
}

export async function deleteContent(slug: string): Promise<void> {
  await apiRequest({ method: 'DELETE', path: `/api/content/${slug}`, parser: input => parseResponse(okResponseSchema, input) })
}

export async function listAssets(): Promise<AssetRecord[]> {
  return apiRequest({ method: 'GET', path: '/api/assets', parser: parseAssetRecordList })
}

export async function saveAsset(record: Partial<AssetRecord> & { name: string }): Promise<AssetRecord> {
  return apiRequest({ method: 'PUT', path: `/api/assets/${record.name}`, body: record, parser: input => parseResponse(assetRecordSchema, input) })
}

export async function deleteAsset(name: string): Promise<void> {
  await apiRequest({ method: 'DELETE', path: `/api/assets/${name}`, parser: input => parseResponse(okResponseSchema, input) })
}

export async function getStats(): Promise<AdminStats> {
  return apiRequest({ method: 'GET', path: '/api/stats', parser: parseAdminStats })
}

import type { ImageRecord } from '../../../shared/contracts/index.ts'
import { addLocalImages } from './localStore.ts'

export type ImageDimensions = { width: number; height: number; aspectRatio: number }

export function extractImageDimensions(file: File): Promise<ImageDimensions> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve({
        width: img.naturalWidth,
        height: img.naturalHeight,
        aspectRatio: img.naturalWidth / img.naturalHeight,
      })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to load image'))
    }
    img.src = url
  })
}

export async function collectImageDimensions(files: File[]): Promise<Map<string, ImageDimensions>> {
  const dimsMap = new Map<string, ImageDimensions>()
  await Promise.all(
    files.map(async (file, i) => {
      try {
        dimsMap.set(String(i), await extractImageDimensions(file))
      } catch {
        // Dimension extraction is best effort.
      }
    }),
  )
  return dimsMap
}

export async function uploadImagesLocal(files: File[], _folder?: string): Promise<ImageRecord[]> {
  const { compressToWebP } = await import('../imageCompress.ts')
  const recs: ImageRecord[] = []

  for (const file of files) {
    if (!file.type.startsWith('image/')) continue
    if (file.size > 10 * 1024 * 1024) continue

    try {
      const compressed = await compressToWebP(file)
      recs.push({
        id: crypto.randomUUID(),
        filename: file.name,
        url: compressed.url,
        webpUrl: compressed.webpUrl,
        size: compressed.originalSize,
        webpSize: compressed.webpSize,
        width: compressed.width,
        height: compressed.height,
        aspectRatio: compressed.aspectRatio,
        uploadedAt: new Date().toISOString(),
      })
    } catch {
      recs.push({
        id: crypto.randomUUID(),
        filename: file.name,
        url: await toDataURL(file),
        size: file.size,
        uploadedAt: new Date().toISOString(),
      })
    }
  }

  if (recs.length > 0) addLocalImages(recs)
  return recs
}

function toDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

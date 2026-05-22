/**
 * ImageCompress — Client-side WebP conversion + dimension extraction
 * ─────────────────────────────────────────────────────────────────────────────
 * Uses Canvas + OffscreenCanvas (where supported) to:
 *   1. Extract natural width / height for aspect-ratio calculation
 *   2. Re-encode as WebP (quality 0.82 by default)
 *   3. Keep the original format as a fallback via the `url` field
 *
 * All processing happens off the main thread-equivalent via createImageBitmap.
 */

export interface CompressedResult {
  /** Original data-URL (preserved for compatibility) */
  url: string
  /** WebP data-URL (smaller, generated) */
  webpUrl: string
  /** Natural pixel width */
  width: number
  /** Natural pixel height */
  height: number
  /** width / height */
  aspectRatio: number
  /** Original file size in bytes */
  originalSize: number
  /** WebP file size in bytes (approximate — derived from base64 length) */
  webpSize: number
}

/** Compress a File to WebP and extract dimensions */
export async function compressToWebP(
  file: File,
  quality = 0.82,
  maxDimension = 2560
): Promise<CompressedResult> {
  const url = await toDataURL(file)

  // ── Decode image (off-main-thread where supported) ──
  const blob = await fetch(url).then(r => r.blob())
  const bmp = await createImageBitmap(blob)

  // ── Compute output size (respect maxDimension, maintain ratio) ──
  let dw = bmp.width
  let dh = bmp.height
  if (dw > maxDimension || dh > maxDimension) {
    const scale = maxDimension / Math.max(dw, dh)
    dw = Math.round(dw * scale)
    dh = Math.round(dh * scale)
  }

  // ── Draw & export as WebP ──
  const canvas = document.createElement('canvas')
  canvas.width = dw
  canvas.height = dh
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(bmp, 0, 0, dw, dh)

  // Capture dimensions BEFORE closing bitmap
  const origW = bmp.width
  const origH = bmp.height
  bmp.close()

  const webpUrl = canvas.toDataURL('image/webp', quality)

  // ── Approximate WebP byte size from base64 string ──
  const base64Part = webpUrl.split(',')[1] || ''
  const webpSize = Math.round(base64Part.length * 0.75) // base64 → bytes

  return {
    url,
    webpUrl,
    width: origW,
    height: origH,
    aspectRatio: origW / origH,
    originalSize: file.size,
    webpSize,
  }
}

/** Extract dimensions from a data-URL without re-encoding */
export async function getImageDimensions(src: string): Promise<{ width: number; height: number; aspectRatio: number }> {
  const blob = await fetch(src).then(r => r.blob())
  const bmp = await createImageBitmap(blob)
  const result = { width: bmp.width, height: bmp.height, aspectRatio: bmp.width / bmp.height }
  bmp.close()
  return result
}

function toDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

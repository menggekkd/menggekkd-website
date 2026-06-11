import { openLightbox } from '../../../site/components/Lightbox.ts'
import type { Artwork } from '../../../data/artworks.ts'
import { getLocalized } from '../../../data/i18n.ts'
import type { ImageRecord } from '../../utils/api.ts'

export function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const base = 1024
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.floor(Math.log(bytes) / Math.log(base))
  return `${parseFloat((bytes / Math.pow(base, index)).toFixed(1))} ${units[index]}`
}

export function formatAspect(image: ImageRecord): string {
  const ratio = image.aspectRatio || (image.width && image.height ? image.width / image.height : 0)
  return ratio ? `${ratio.toFixed(2)}:1` : '?:1'
}

export function imageUrl(image: ImageRecord): string {
  return image.webpUrl || image.url
}

export function matchesSearch(image: ImageRecord, query: string): boolean {
  if (!query) return true
  const alt = getLocalized(image.alt || '')
  const description = getLocalized(image.description || '')
  return (
    image.filename.toLowerCase().includes(query) ||
    alt.toLowerCase().includes(query) ||
    description.toLowerCase().includes(query) ||
    (image.tags || []).some(tag => tag.toLowerCase().includes(query)) ||
    (image.folders || []).join(' ').toLowerCase().includes(query)
  )
}

function toArtwork(image: ImageRecord): Artwork {
  return {
    id: image.id,
    url: imageUrl(image),
    thumbnail: imageUrl(image),
    title: { en: image.filename, zh: image.filename },
    description: {
      en: getLocalized(image.alt || '') || getLocalized(image.description || '') || '',
      zh: (typeof image.alt !== 'string' ? image.alt?.zh : '') || (typeof image.description !== 'string' ? image.description?.zh : '') || getLocalized(image.alt || '') || '',
    },
    date: image.uploadedAt,
    category: 'illustrations',
    aspectRatio: image.aspectRatio || (image.width && image.height ? image.width / image.height : 1),
    featured: false,
    tags: image.tags,
  }
}

export function openLightboxAdapter(image: ImageRecord, images: ImageRecord[]): void {
  openLightbox(image.id, images.map(toArtwork))
}

export function downloadImage(image: ImageRecord): void {
  const anchor = document.createElement('a')
  anchor.href = imageUrl(image)
  anchor.download = image.filename
  anchor.click()
}

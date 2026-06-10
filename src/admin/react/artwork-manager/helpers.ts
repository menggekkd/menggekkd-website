import { artworks as builtInArtworks } from '../../../data/artworks.ts'
import type { Artwork } from '../../../data/artworks.ts'
import { getVisibleCatalogItems, removeCatalogItemWithTombstone } from '../../../shared/content/catalogTombstones.ts'
import { getAdminArtworks } from '../../data/bridge.ts'

export const CATEGORIES: Artwork['category'][] = ['illustrations', '3d', 'videos']

export function currentArtworks(): Artwork[] {
  const adminArtworks = getAdminArtworks()
  return getVisibleCatalogItems(adminArtworks.length > 0 ? adminArtworks : builtInArtworks)
}

export function storedArtworks(): Artwork[] {
  const adminArtworks = getAdminArtworks()
  return adminArtworks.length > 0 ? adminArtworks : builtInArtworks
}

export function removeArtworkFromCatalog(id: string): Artwork[] {
  return removeCatalogItemWithTombstone(storedArtworks(), builtInArtworks, id)
}

export function localizedText(text: Artwork['title']): string {
  return typeof text === 'string' ? text : text.en
}

export function today(): string {
  return new Date().toISOString().slice(0, 10)
}

function createArtworkId(): string {
  return `aw-${today().replace(/-/g, '')}-${String(Date.now() % 1000).padStart(3, '0')}`
}

export function createEmptyArtwork(): Artwork {
  return {
    id: createArtworkId(),
    url: '',
    thumbnail: '',
    title: { en: '', zh: '' },
    description: { en: '', zh: '' },
    date: today(),
    category: 'illustrations',
    aspectRatio: 1,
    featured: false,
  }
}

export function normalizeExternalUrls(externalUrl: Artwork['externalUrl']): string[] {
  if (Array.isArray(externalUrl)) return externalUrl
  return externalUrl ? [externalUrl] : ['']
}

export function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const base = 1024
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.floor(Math.log(bytes) / Math.log(base))
  return `${parseFloat((bytes / Math.pow(base, index)).toFixed(1))} ${units[index]}`
}

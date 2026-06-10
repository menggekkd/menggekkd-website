import type { LocalizedString } from '../i18n.ts'

export interface Artwork {
  id: string
  url: string           // full-resolution image URL
  thumbnail: string     // smaller thumbnail for grid view
  title: LocalizedString
  description: LocalizedString
  date: string          // ISO 8601 date string, e.g. "2025-08-15"
  category: 'illustrations' | '3d' | 'videos'
  aspectRatio: number   // width ÷ height
  featured: boolean     // shown in the hero Carousel
  tags?: string[]
  externalUrl?: string | string[]
  hidden?: boolean      // admin tombstone for suppressing built-in fallback items
}

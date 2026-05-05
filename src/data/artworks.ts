/**
 * artworks.ts — Image gallery data source
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for all artwork images.
 * UI components must not hard-code any image data — read from here only.
 *
 * aspectRatio: width / height  (e.g. 16/9 = 1.777, 1/1 = 1, 4/5 = 0.8)
 */

export interface Artwork {
  id: string
  url: string           // full-resolution image URL
  thumbnail: string     // smaller thumbnail for grid view
  title: string
  description: string
  date: string          // ISO 8601 date string, e.g. "2025-08-15"
  category: 'illustrations' | '3d' | 'videos'
  aspectRatio: number   // width ÷ height
  featured: boolean     // shown in the hero Carousel
  tags?: string[]
}

export const artworks: Artwork[] = [
  {
    id: 'aw-001',
    url: '/assets/artworks/aw-001.jpg',
    thumbnail: '/assets/artworks/thumb/aw-001.jpg',
    title: 'Sample Artwork 1',
    description: 'A placeholder artwork. Replace with your actual work.',
    date: '2025-01-15',
    category: 'illustrations',
    aspectRatio: 16 / 9,
    featured: true,
    tags: ['illustration', '2d'],
  },
  {
    id: 'aw-002',
    url: '/assets/artworks/aw-002.jpg',
    thumbnail: '/assets/artworks/thumb/aw-002.jpg',
    title: 'Sample Artwork 2',
    description: 'A placeholder artwork. Replace with your actual work.',
    date: '2024-12-01',
    category: 'illustrations',
    aspectRatio: 4 / 5,
    featured: false,
    tags: ['character', 'concept'],
  },
  {
    id: 'aw-003',
    url: '/assets/artworks/aw-003.jpg',
    thumbnail: '/assets/artworks/thumb/aw-003.jpg',
    title: 'Sample Artwork 3',
    description: 'A placeholder artwork. Replace with your actual work.',
    date: '2024-08-11',
    category: '3d',
    aspectRatio: 4 / 3,
    featured: false,
    tags: ['3d', 'model'],
  },
  {
    id: 'aw-004',
    url: '/assets/artworks/aw-004.jpg',
    thumbnail: '/assets/artworks/thumb/aw-004.jpg',
    title: 'Sample Artwork 4',
    description: 'A placeholder artwork. Replace with your actual work.',
    date: '2024-09-05',
    category: 'illustrations',
    aspectRatio: 16 / 9,
    featured: false,
    tags: ['illustration'],
  },
  {
    id: 'aw-005',
    url: '/assets/artworks/aw-005.jpg',
    thumbnail: '/assets/artworks/thumb/aw-005.jpg',
    title: 'Sample Artwork 5',
    description: 'A placeholder artwork. Replace with your actual work.',
    date: '2025-05-18',
    category: '3d',
    aspectRatio: 16 / 10,
    featured: true,
    tags: ['scene', '3d'],
  },
  {
    id: 'aw-006',
    url: '/assets/artworks/aw-006.jpg',
    thumbnail: '/assets/artworks/thumb/aw-006.jpg',
    title: 'Sample Artwork 6',
    description: 'A placeholder artwork. Replace with your actual work.',
    date: '2025-06-22',
    category: 'illustrations',
    aspectRatio: 2 / 3,
    featured: false,
    tags: ['character'],
  },
]

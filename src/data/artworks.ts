/**
 * artworks.ts — Image gallery data source
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for all artwork images.
 * UI components must not hard-code any image data — read from here only.
 *
 * aspectRatio: width / height  (e.g. 16/9 = 1.777, 1/1 = 1, 4/5 = 0.8)
 */

import { illustrationArtworks } from './artworks/illustrations.ts'
import { threeDArtworks } from './artworks/threeD.ts'
import { videoArtworks } from './artworks/videos.ts'
import type { Artwork } from './artworks/types.ts'

export type { Artwork } from './artworks/types.ts'

const artworkGroups: Artwork[] = [
  ...illustrationArtworks,
  ...threeDArtworks,
  ...videoArtworks,
]

export const artworks: Artwork[] = artworkGroups
  .map((artwork, index) => ({ artwork, index }))
  .sort((a, b) => {
    const byDate = b.artwork.date.localeCompare(a.artwork.date)
    return byDate || a.index - b.index
  })
  .map(item => item.artwork)

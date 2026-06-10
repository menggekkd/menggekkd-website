import { threeDLegacyArtworks } from './threeDLegacy.ts'
import { threeDRecentArtworks } from './threeDRecent.ts'
import type { Artwork } from './types.ts'

export const threeDMainArtworks: Artwork[] = [
  ...threeDRecentArtworks,
  ...threeDLegacyArtworks,
]

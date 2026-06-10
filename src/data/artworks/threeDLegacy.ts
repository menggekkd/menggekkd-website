import { threeDLegacyAArtworks } from './threeDLegacyA.ts'
import { threeDLegacyBArtworks } from './threeDLegacyB.ts'
import type { Artwork } from './types.ts'

export const threeDLegacyArtworks: Artwork[] = [
  ...threeDLegacyAArtworks,
  ...threeDLegacyBArtworks,
]

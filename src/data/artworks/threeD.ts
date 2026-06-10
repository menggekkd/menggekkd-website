import { threeDMainArtworks } from './threeDMain.ts'
import { threeDRenderedArtworks } from './threeDRendered.ts'
import { threeDSolidArtworks } from './threeDSolid.ts'
import { threeDWireRigArtworks } from './threeDWireRig.ts'
import type { Artwork } from './types.ts'

export const threeDArtworks: Artwork[] = [
  ...threeDMainArtworks,
  ...threeDRenderedArtworks,
  ...threeDSolidArtworks,
  ...threeDWireRigArtworks,
]

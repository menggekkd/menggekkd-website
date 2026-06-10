import { illustrationArtworks2023 } from './illustrations/2023.ts'
import { illustrationArtworks2024 } from './illustrations/2024.ts'
import { illustrationArtworks2025 } from './illustrations/2025.ts'
import { illustrationArtworks2026 } from './illustrations/2026.ts'
import type { Artwork } from './types.ts'

export const illustrationArtworks: Artwork[] = [
  ...illustrationArtworks2026,
  ...illustrationArtworks2025,
  ...illustrationArtworks2024,
  ...illustrationArtworks2023,
]

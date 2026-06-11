import { describe, expect, it } from 'vitest'
import {
  getArtworkThumbnailSrc,
  toGeneratedArtworkThumbnailPath,
} from './artworkAssets.ts'

describe('artwork asset helpers', () => {
  it('maps public artwork images to generated thumbnails', () => {
    expect(toGeneratedArtworkThumbnailPath('/artworks/illustrations/Mesmerizer.webp'))
      .toBe('/artworks-thumbs/illustrations/Mesmerizer.webp')
  })

  it('preserves query strings and hashes when deriving thumbnail paths', () => {
    expect(toGeneratedArtworkThumbnailPath('/artworks/3dworks/Robot.webp?v=1#preview'))
      .toBe('/artworks-thumbs/3dworks/Robot.webp?v=1#preview')
  })

  it('keeps non-public-artwork image sources unchanged', () => {
    expect(toGeneratedArtworkThumbnailPath('/api/images/file/image-id')).toBeNull()
    expect(toGeneratedArtworkThumbnailPath('https://cdn.example.com/image.webp')).toBeNull()
  })

  it('prefers an explicit generated thumbnail before falling back to full image', () => {
    expect(getArtworkThumbnailSrc({
      thumbnail: '/artworks/illustrations/Mesmerizer.webp',
      url: '/artworks/illustrations/Mesmerizer-full.webp',
    })).toBe('/artworks-thumbs/illustrations/Mesmerizer.webp')

    expect(getArtworkThumbnailSrc({
      thumbnail: '/api/images/file/image-id',
      url: '/artworks/illustrations/Mesmerizer.webp',
    })).toBe('/api/images/file/image-id')
  })
})

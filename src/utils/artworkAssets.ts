export interface ArtworkImageSources {
  thumbnail: string
  url: string
}

const ARTWORKS_PREFIX = '/artworks/'
const ARTWORK_THUMBNAILS_PREFIX = '/artworks-thumbs/'

export function toGeneratedArtworkThumbnailPath(src: string): string | null {
  if (src.startsWith(ARTWORK_THUMBNAILS_PREFIX)) return src
  if (!src.startsWith(ARTWORKS_PREFIX)) return null

  return `${ARTWORK_THUMBNAILS_PREFIX}${src.slice(ARTWORKS_PREFIX.length)}`
}

export function getArtworkThumbnailSrc({ thumbnail, url }: ArtworkImageSources): string {
  return toGeneratedArtworkThumbnailPath(thumbnail)
    ?? thumbnail
    ?? toGeneratedArtworkThumbnailPath(url)
    ?? url
}

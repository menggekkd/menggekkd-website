import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react'
import type { Artwork } from '../../data/artworks.ts'
import { getLocalized } from '../../data/i18n.ts'
import { getArtworkThumbnailSrc } from '../../utils/artworkAssets.ts'
import { openLightbox } from './Lightbox.ts'

export interface MasonryGalleryIslandProps {
  artworks: Artwork[]
  title?: string
}

function getColumnCount(): number {
  return window.innerWidth <= 768 ? 2 : 3
}

function distributeArtworks(artworks: Artwork[], columnCount: number): Artwork[][] {
  const columns = Array.from({ length: columnCount }, () => [] as Artwork[])
  const columnHeights = new Array(columnCount).fill(0)

  artworks.forEach(artwork => {
    let minColumnIndex = 0
    let minHeight = columnHeights[0]

    for (let i = 1; i < columnCount; i++) {
      if (columnHeights[i] < minHeight) {
        minHeight = columnHeights[i]
        minColumnIndex = i
      }
    }

    columns[minColumnIndex].push(artwork)
    columnHeights[minColumnIndex] += 1 / artwork.aspectRatio
  })

  return columns
}

export function MasonryGalleryIsland({ artworks, title }: MasonryGalleryIslandProps): ReactElement {
  const [columnCount, setColumnCount] = useState(getColumnCount)
  const columns = useMemo(() => distributeArtworks(artworks, columnCount), [artworks, columnCount])

  useEffect(() => {
    const handleResize = () => {
      setColumnCount(getColumnCount())
    }

    window.addEventListener('resize', handleResize)
    handleResize()

    return () => {
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  return (
    <section className="masonry-section" id="gallery">
      {title ? <h2 className="masonry-section-title">{title}</h2> : null}

      <div className="masonry-grid" role="list">
        {columns.map((column, index) => (
          <div className="masonry-col" key={index}>
            {column.map(artwork => (
              <MasonryItem artwork={artwork} artworks={artworks} key={artwork.id} />
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}

interface MasonryItemProps {
  artwork: Artwork
  artworks: Artwork[]
}

function MasonryItem({ artwork, artworks }: MasonryItemProps): ReactElement {
  const [isLoaded, setIsLoaded] = useState(false)
  const title = getLocalized(artwork.title)
  const open = useCallback(() => {
    openLightbox(artwork.id, artworks)
  }, [artwork.id, artworks])

  return (
    <div
      className="masonry-item"
      role="listitem"
      tabIndex={0}
      aria-label={title}
      onClick={open}
      onKeyDown={event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          open()
        }
      }}
    >
      <div
        className={`masonry-item-inner${isLoaded ? ' is-loaded' : ''}`}
        style={{ aspectRatio: String(artwork.aspectRatio) }}
      >
        <img
          className={`masonry-img${isLoaded ? ' is-loaded' : ''}`}
          src={getArtworkThumbnailSrc(artwork)}
          alt={title}
          loading="lazy"
          decoding="async"
          onLoad={() => setIsLoaded(true)}
        />

        <div className="masonry-item-overlay" aria-hidden="true">
          <span className="masonry-item-label">{title}</span>
        </div>
      </div>
    </div>
  )
}

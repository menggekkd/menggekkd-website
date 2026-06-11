import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import type { Artwork } from '../../data/artworks.ts'
import { getLocalized } from '../../data/i18n.ts'
import { openLightbox } from './Lightbox.ts'

export interface CarouselIslandProps {
  allArtworks: Artwork[]
  artworks: Artwork[]
  autoplay?: boolean
  autoplayInterval?: number
  title?: string
}

export function CarouselIsland({
  allArtworks,
  artworks,
  autoplay = false,
  autoplayInterval = 4000,
  title,
}: CarouselIslandProps): ReactElement | null {
  const featured = useMemo(() => artworks.filter(artwork => artwork.featured), [artworks])
  const [current, setCurrent] = useState(0)
  const currentRef = useRef(0)
  const touchX = useRef(0)

  const goTo = useCallback((index: number) => {
    if (!featured.length) return

    setCurrent((index + featured.length) % featured.length)
  }, [featured.length])

  const resetTimerRef = useRef<() => void>(() => undefined)

  useEffect(() => {
    currentRef.current = current
  }, [current])

  useEffect(() => {
    if (!autoplay || !featured.length) return undefined

    const startTimer = () => window.setInterval(() => {
      goTo(currentRef.current + 1)
    }, autoplayInterval)

    let timer = startTimer()
    resetTimerRef.current = () => {
      window.clearInterval(timer)
      timer = startTimer()
    }

    return () => {
      window.clearInterval(timer)
      resetTimerRef.current = () => undefined
    }
  }, [autoplay, autoplayInterval, featured.length, goTo])

  const navigate = useCallback((index: number) => {
    goTo(index)
    resetTimerRef.current()
  }, [goTo])

  if (!featured.length) return null

  return (
    <section className="carousel-section" id="featured">
      {title ? <h2 className="carousel-section-title">{title}</h2> : null}

      <div
        className="carousel-viewport"
        onTouchStart={event => {
          touchX.current = event.touches[0]?.clientX ?? 0
        }}
        onTouchEnd={event => {
          const dx = (event.changedTouches[0]?.clientX ?? 0) - touchX.current
          if (Math.abs(dx) > 50) {
            navigate(dx < 0 ? current + 1 : current - 1)
          }
        }}
      >
        <div className="carousel-track" style={{ transform: `translateX(-${current * 100}%)` }}>
          {featured.map((artwork, index) => {
            const slideTitle = getLocalized(artwork.title)

            return (
              <div
                className="carousel-slide"
                aria-label={slideTitle}
                key={artwork.id}
                onClick={() => openLightbox(artwork.id, allArtworks)}
              >
                <img
                  className="carousel-slide-img"
                  src={artwork.url}
                  alt={slideTitle}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                />
                <div className="carousel-slide-caption" aria-hidden="true">
                  <span className="carousel-slide-caption-title">{slideTitle}</span>
                </div>
              </div>
            )
          })}
        </div>

        <button
          className="carousel-btn carousel-prev"
          type="button"
          aria-label="Previous slide"
          onClick={() => navigate(current - 1)}
        >
          <i className="fa-solid fa-chevron-left" aria-hidden="true" />
        </button>

        <button
          className="carousel-btn carousel-next"
          type="button"
          aria-label="Next slide"
          onClick={() => navigate(current + 1)}
        >
          <i className="fa-solid fa-chevron-right" aria-hidden="true" />
        </button>

        <div className="carousel-dots" role="tablist" aria-label="Slides">
          {featured.map((artwork, index) => (
            <button
              className={`carousel-dot${index === current ? ' is-active' : ''}`}
              type="button"
              role="tab"
              aria-label={`Slide ${index + 1}`}
              key={artwork.id}
              onClick={() => navigate(index)}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

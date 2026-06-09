import { createElement } from 'react'
import type { Artwork } from '../data/artworks.ts'
import { mountReactRoot, type ReactRootCleanup } from '../shared/react/mountReactRoot.tsx'
import { CarouselIsland } from './CarouselIsland.tsx'

export interface CarouselOptions {
  title?: string
  autoplay?: boolean
  autoplayInterval?: number
}

export type CarouselCleanup = () => void

export function mountCarousel(
  container: HTMLElement,
  artworks: Artwork[],
  allArtworks: Artwork[],
  options: CarouselOptions = {},
): CarouselCleanup {
  if (!artworks.some(artwork => artwork.featured)) return () => {}

  const host = document.createElement('div')
  host.dataset.reactIsland = 'carousel'
  container.appendChild(host)

  const cleanup: ReactRootCleanup = mountReactRoot(
    host,
    createElement(CarouselIsland, {
      allArtworks,
      artworks,
      autoplay: options.autoplay,
      autoplayInterval: options.autoplayInterval,
      title: options.title,
    }),
  )

  return () => {
    cleanup()
    host.remove()
  }
}

import { createElement } from 'react'
import type { Artwork } from '../data/artworks.ts'
import { mountReactRoot, type ReactRootCleanup } from '../shared/react/mountReactRoot.tsx'
import { MasonryGalleryIsland } from './MasonryGalleryIsland.tsx'

export interface MasonryOptions {
  title?: string
}

export type MasonryGalleryCleanup = () => void

export function mountMasonryGallery(
  container: HTMLElement,
  artworks: Artwork[],
  options: MasonryOptions = {},
): MasonryGalleryCleanup {
  if (!artworks.length) return () => {}

  const host = document.createElement('div')
  host.dataset.reactIsland = 'masonry-gallery'
  container.appendChild(host)

  const cleanup: ReactRootCleanup = mountReactRoot(
    host,
    createElement(MasonryGalleryIsland, {
      artworks,
      title: options.title,
    }),
  )

  return () => {
    cleanup()
    host.remove()
  }
}

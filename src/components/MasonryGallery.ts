/**
 * MasonryGallery Component — CSS-columns waterfall with CLS prevention
 * ─────────────────────────────────────────────────────────────────────────────
 * Uses `aspect-ratio` CSS to pre-reserve height for each image slot,
 * eliminating layout shifts during image load.
 *
 * Columns: 3 (default) → 2 (≤768px) → 2 scaled (≤480px, no 1-col).
 */

import type { Artwork } from '../data/artworks.ts'
import { openLightbox } from './Lightbox.ts'
import { getLocalized } from '../data/i18n.ts'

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

  // ── Section wrapper ────────────────────────────────────────────────────
  const section = document.createElement('section')
  section.className = 'masonry-section'
  section.id = 'gallery'

  if (options.title) {
    const h2 = document.createElement('h2')
    h2.className = 'masonry-section-title'
    h2.textContent = options.title
    section.appendChild(h2)
  }

  // ── Grid ───────────────────────────────────────────────────────────────
  const grid = document.createElement('div')
  grid.className = 'masonry-grid'
  grid.setAttribute('role', 'list')

  // Create DOM items once
  const domItems = artworks.map(aw => {
    const item = document.createElement('div')
    item.className = 'masonry-item'
    item.setAttribute('role', 'listitem')
    item.setAttribute('tabindex', '0')
    item.setAttribute('aria-label', getLocalized(aw.title))

    const inner = document.createElement('div')
    inner.className = 'masonry-item-inner'
    inner.style.aspectRatio = String(aw.aspectRatio)

    const img = document.createElement('img')
    img.className = 'masonry-img'
    img.alt = getLocalized(aw.title)
    img.loading = 'lazy'
    img.decoding = 'async'

    img.addEventListener('load', () => {
      img.classList.add('is-loaded')
      inner.classList.add('is-loaded')
    })
    img.src = aw.thumbnail

    const overlay = document.createElement('div')
    overlay.className = 'masonry-item-overlay'
    overlay.setAttribute('aria-hidden', 'true')

    const label = document.createElement('span')
    label.className = 'masonry-item-label'
    label.textContent = getLocalized(aw.title)
    overlay.appendChild(label)

    inner.append(img, overlay)
    item.appendChild(inner)

    const open = () => openLightbox(aw.id, artworks)
    item.addEventListener('click', open)
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        open()
      }
    })

    return item
  })

  // Distribute items into JS-managed columns
  let currentCols = 0
  const renderCols = () => {
    const numCols = window.innerWidth <= 768 ? 2 : 3
    if (numCols === currentCols) return
    currentCols = numCols

    grid.innerHTML = ''
    const cols: HTMLElement[] = []
    for (let i = 0; i < numCols; i++) {
      const col = document.createElement('div')
      col.className = 'masonry-col'
      cols.push(col)
      grid.appendChild(col)
    }

    // Track relative height of each column (1 / aspect ratio)
    const colHeights = new Array(numCols).fill(0)

    // Place each item in the column with the shortest current height
    artworks.forEach((aw, i) => {
      let minColIndex = 0
      let minHeight = colHeights[0]
      for (let j = 1; j < numCols; j++) {
        if (colHeights[j] < minHeight) {
          minHeight = colHeights[j]
          minColIndex = j
        }
      }

      cols[minColIndex].appendChild(domItems[i])
      colHeights[minColIndex] += 1 / aw.aspectRatio
    })
  }

  window.addEventListener('resize', renderCols)
  renderCols()

  section.appendChild(grid)
  container.appendChild(section)

  return () => {
    window.removeEventListener('resize', renderCols)
    section.remove()
  }
}

/**
 * EmbedsGrid Component — YouTube / Sketchfab iFrame grid
 * ─────────────────────────────────────────────────────────────────────────────
 * Reads embeds.ts data and renders a 2-column responsive grid.
 * Each iFrame wrapper uses `aspect-ratio` to prevent CLS.
 */

import type { EmbedItem } from '../data/embeds.ts'

export interface EmbedsGridOptions {
  title?: string
}

export function mountEmbedsGrid(
  container: HTMLElement,
  embeds: EmbedItem[],
  options: EmbedsGridOptions = {},
): void {
  if (!embeds.length) return

  // ── Section wrapper ────────────────────────────────────────────────────
  const section = document.createElement('section')
  section.className = 'embeds-section'
  section.id = 'embeds'

  if (options.title) {
    const h2 = document.createElement('h2')
    h2.className = 'embeds-section-title'
    h2.textContent = options.title
    section.appendChild(h2)
  }

  // ── Grid ───────────────────────────────────────────────────────────────
  const grid = document.createElement('div')
  grid.className = 'embeds-grid'

  embeds.forEach(em => {
    const card = document.createElement('div')
    card.className = 'embed-card'
    card.dataset.embedType = em.type

    // iFrame wrapper — pre-allocate height with aspect-ratio
    const frameWrap = document.createElement('div')
    frameWrap.className = 'embed-frame-wrap'
    frameWrap.style.aspectRatio = String(em.aspectRatio)

    const iframe = document.createElement('iframe')
    iframe.className = 'embed-iframe'
    iframe.src = em.iframeUrl
    iframe.title = em.title
    iframe.loading = 'lazy'
    iframe.setAttribute('allowfullscreen', '')
    iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture')
    iframe.setAttribute('frameborder', '0')

    // Mark as loaded once iFrame fires load event
    iframe.addEventListener('load', () => {
      frameWrap.classList.add('is-loaded')
    })

    frameWrap.appendChild(iframe)

    // Card body
    const body = document.createElement('div')
    body.className = 'embed-card-body'

    const title = document.createElement('h3')
    title.className = 'embed-card-title'
    title.textContent = em.title

    body.appendChild(title)

    if (em.description) {
      const desc = document.createElement('p')
      desc.className = 'embed-card-desc'
      desc.textContent = em.description
      body.appendChild(desc)
    }

    card.append(frameWrap, body)
    grid.appendChild(card)
  })

  section.appendChild(grid)
  container.appendChild(section)
}

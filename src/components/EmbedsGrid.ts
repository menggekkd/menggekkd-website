/**
 * EmbedsGrid Component — YouTube / Sketchfab iFrame grid
 * ─────────────────────────────────────────────────────────────────────────────
 * Reads embeds.ts data and renders a 2-column responsive grid.
 * Each iFrame wrapper uses `aspect-ratio` to prevent CLS.
 */

import type { EmbedItem } from '../data/embeds.ts'
import { getPlatformIcon } from '../utils/platform.ts'
import { getLocalized } from '../data/i18n.ts'
import { getSafeEmbedUrl } from '../utils/embedUrl.ts'

export interface EmbedsGridOptions {
  title?: string
}

export type EmbedsGridCleanup = () => void

function getEmbedExternalUrl(embed: EmbedItem): string | null {
  if (embed.externalUrl) return embed.externalUrl

  const iframeUrl = getSafeEmbedUrl(embed.type, embed.iframeUrl)
  if (!iframeUrl) return null

  try {
    const url = new URL(iframeUrl)

    if (embed.type === 'youtube') {
      const match = url.pathname.match(/\/embed\/([^/]+)/)
      return match ? `https://www.youtube.com/watch?v=${match[1]}` : iframeUrl
    }

    if (embed.type === 'bilibili') {
      const bvid = url.searchParams.get('bvid')
      return bvid ? `https://www.bilibili.com/video/${bvid}` : iframeUrl
    }

    if (embed.type === 'sketchfab') {
      const match = url.pathname.match(/\/models\/([^/]+)\/embed/)
      return match ? `https://sketchfab.com/models/${match[1]}` : iframeUrl
    }

    return iframeUrl
  } catch {
    return null
  }
}

export function mountEmbedsGrid(
  container: HTMLElement,
  embeds: EmbedItem[],
  options: EmbedsGridOptions = {},
): EmbedsGridCleanup {
  if (!embeds.length) return () => {}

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
    const safeIframeUrl = getSafeEmbedUrl(em.type, em.iframeUrl)
    if (!safeIframeUrl) return

    const card = document.createElement('div')
    card.className = 'embed-card'
    card.dataset.embedType = em.type

    // iFrame wrapper — pre-allocate height with aspect-ratio
    const frameWrap = document.createElement('div')
    frameWrap.className = 'embed-frame-wrap'
    frameWrap.style.aspectRatio = String(em.aspectRatio)

    const iframe = document.createElement('iframe')
    iframe.className = 'embed-iframe'
    iframe.src = safeIframeUrl
    iframe.title = getLocalized(em.title)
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

    const textWrap = document.createElement('div')
    textWrap.className = 'embed-card-body-text'

    const title = document.createElement('h3')
    title.className = 'embed-card-title'
    title.textContent = getLocalized(em.title)
    textWrap.appendChild(title)

    if (em.description) {
      const desc = document.createElement('p')
      desc.className = 'embed-card-desc'
      desc.textContent = getLocalized(em.description)
      textWrap.appendChild(desc)
    }

    body.appendChild(textWrap)

    const externalUrl = getEmbedExternalUrl(em)
    if (externalUrl) {
      const externalLink = document.createElement('a')
      externalLink.className = 'embed-open-link'
      externalLink.href = externalUrl
      externalLink.target = '_blank'
      externalLink.rel = 'noopener noreferrer'
      externalLink.setAttribute('aria-label', `Open ${getLocalized(em.title)}`)
      externalLink.innerHTML = `<i class="${getPlatformIcon(externalUrl)}" aria-hidden="true"></i>`
      body.appendChild(externalLink)
    }

    card.append(frameWrap, body)
    grid.appendChild(card)
  })

  section.appendChild(grid)
  container.appendChild(section)

  return () => {
    section.remove()
  }
}

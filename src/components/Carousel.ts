/**
 * Carousel Component — Featured artwork slideshow
 * ─────────────────────────────────────────────────────────────────────────────
 * Horizontal sliding, touch swipe, dot indicators.
 * Clicking a slide opens the lightbox.
 */

import type { Artwork } from '../data/artworks.ts'
import { openLightbox } from './Lightbox.ts'
import { getLocalized } from '../data/i18n.ts'

export interface CarouselOptions {
  title?: string
  autoplay?: boolean
  autoplayInterval?: number  // ms
}

export type CarouselCleanup = () => void

export function mountCarousel(
  container: HTMLElement,
  artworks: Artwork[],
  allArtworks: Artwork[],
  options: CarouselOptions = {},
): CarouselCleanup {
  const featured = artworks.filter(a => a.featured)
  if (!featured.length) return () => {}

  const { autoplay = false, autoplayInterval = 4000 } = options

  // ── Section wrapper ────────────────────────────────────────────────────
  const section = document.createElement('section')
  section.className = 'carousel-section'
  section.id = 'featured'

  if (options.title) {
    const h2 = document.createElement('h2')
    h2.className = 'carousel-section-title'
    h2.textContent = options.title
    section.appendChild(h2)
  }

  // ── Viewport ───────────────────────────────────────────────────────────
  const viewport = document.createElement('div')
  viewport.className = 'carousel-viewport'

  const track = document.createElement('div')
  track.className = 'carousel-track'

  // ── Slides ─────────────────────────────────────────────────────────────
  featured.forEach(aw => {
    const slide = document.createElement('div')
    slide.className = 'carousel-slide'
    slide.setAttribute('aria-label', getLocalized(aw.title))

    const img = document.createElement('img')
    img.className = 'carousel-slide-img'
    img.src = aw.url
    img.alt = getLocalized(aw.title)
    img.loading = 'lazy'
    img.decoding = 'async'

    const caption = document.createElement('div')
    caption.className = 'carousel-slide-caption'
    caption.setAttribute('aria-hidden', 'true')

    const captionTitle = document.createElement('span')
    captionTitle.className = 'carousel-slide-caption-title'
    captionTitle.textContent = getLocalized(aw.title)
    caption.appendChild(captionTitle)

    slide.append(img, caption)
    slide.addEventListener('click', () => openLightbox(aw.id, allArtworks))
    track.appendChild(slide)
  })

  // ── Navigation buttons ─────────────────────────────────────────────────
  const prevBtn = document.createElement('button')
  prevBtn.className = 'carousel-btn carousel-prev'
  prevBtn.setAttribute('aria-label', 'Previous slide')
  prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left" aria-hidden="true"></i>'

  const nextBtn = document.createElement('button')
  nextBtn.className = 'carousel-btn carousel-next'
  nextBtn.setAttribute('aria-label', 'Next slide')
  nextBtn.innerHTML = '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>'

  // ── Dots ───────────────────────────────────────────────────────────────
  const dotsWrap = document.createElement('div')
  dotsWrap.className = 'carousel-dots'
  dotsWrap.setAttribute('role', 'tablist')
  dotsWrap.setAttribute('aria-label', 'Slides')

  const dots: HTMLElement[] = featured.map((_, i) => {
    const dot = document.createElement('button')
    dot.className = 'carousel-dot' + (i === 0 ? ' is-active' : '')
    dot.setAttribute('role', 'tab')
    dot.setAttribute('aria-label', `Slide ${i + 1}`)
    dot.addEventListener('click', () => goTo(i))
    dotsWrap.appendChild(dot)
    return dot
  })

  viewport.append(track, prevBtn, nextBtn, dotsWrap)
  section.appendChild(viewport)

  // ── State & logic ──────────────────────────────────────────────────────
  let current = 0
  let timer: ReturnType<typeof setInterval> | null = null

  function goTo(idx: number): void {
    current = (idx + featured.length) % featured.length
    track.style.transform = `translateX(-${current * 100}%)`
    dots.forEach((d, i) => d.classList.toggle('is-active', i === current))
  }

  prevBtn.addEventListener('click', () => { goTo(current - 1); resetTimer() })
  nextBtn.addEventListener('click', () => { goTo(current + 1); resetTimer() })

  // Touch swipe
  let touchX = 0
  viewport.addEventListener('touchstart', e => { touchX = e.touches[0].clientX }, { passive: true })
  viewport.addEventListener('touchend',   e => {
    const dx = e.changedTouches[0].clientX - touchX
    if (Math.abs(dx) > 50) { goTo(dx < 0 ? current + 1 : current - 1); resetTimer() }
  }, { passive: true })

  // Autoplay
  function startTimer(): void {
    if (!autoplay) return
    timer = setInterval(() => goTo(current + 1), autoplayInterval)
  }
  function resetTimer(): void {
    if (timer) clearInterval(timer)
    startTimer()
  }

  goTo(0)
  startTimer()

  container.appendChild(section)

  return () => {
    if (timer) clearInterval(timer)
    section.remove()
  }
}

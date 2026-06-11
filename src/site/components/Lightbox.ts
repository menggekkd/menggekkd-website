/**
 * Lightbox Component — Full-screen glassmorphism image viewer
 * ─────────────────────────────────────────────────────────────────────────────
 * Features:
 *   - Full-screen overlay with backdrop blur
 *   - Left/right navigation (arrows + keyboard ← → + touch swipe)
 *   - Image zoom on click
 *   - Collapsible details panel (bottom-left) with slide-up/down animation
 *   - Keyboard hints panel (bottom-right, desktop only)
 *   - Idle auto-fade: UI dims after 3 s of no interaction
 *
 * Public API:
 *   openLightbox(artworkId, list)  — open at the given artwork
 *   closeLightbox()                — close programmatically
 */

import type { Artwork } from '../../data/artworks.ts'
import { getLocalized } from '../../data/i18n.ts'
import { buildOverlay, getLightboxElements, type LightboxElements } from './lightbox/dom.ts'
import { IdleTimer } from './lightbox/idle.ts'
import { renderArtworkMetadata, renderExternalLinks, renderKeyboardHints } from './lightbox/metadata.ts'
import { PageScrollLock } from './lightbox/scrollLock.ts'
import { ZoomPanController } from './lightbox/zoomPan.ts'

class LightboxManager {
  private elements: LightboxElements
  private idleTimer: IdleTimer
  private scrollLock = new PageScrollLock()
  private zoomPan: ZoomPanController

  private list: Artwork[] = []
  private currentIndex = 0
  private isOpen = false
  private isExpanded = false
  private touchStartX = 0

  constructor() {
    const overlay = buildOverlay()
    this.elements = getLightboxElements(overlay)
    this.idleTimer = new IdleTimer(this.elements.overlay, () => this.isOpen)
    this.zoomPan = new ZoomPanController(this.elements, () => this.isOpen, this.onActivity)

    document.body.appendChild(this.elements.overlay)
    this.bindEvents()
  }

  private bindEvents(): void {
    this.elements.overlay.addEventListener('click', this.onBackdropClick)
    this.elements.overlay.addEventListener('wheel', this.onOverlayWheel, { passive: false })
    this.elements.overlay.addEventListener('touchmove', this.onOverlayTouchMove, { passive: false })

    this.elements.closeBtn.addEventListener('click', () => this.close())
    this.elements.prevBtn.addEventListener('click', () => this.navigate(-1))
    this.elements.nextBtn.addEventListener('click', () => this.navigate(1))
    this.elements.details.addEventListener('click', () => this.toggleDetails())
    this.zoomPan.bind()

    document.addEventListener('keydown', this.onKeyDown)
    this.elements.overlay.addEventListener('mousemove', this.onActivity)
    this.elements.overlay.addEventListener('mousedown', this.onActivity)
    this.elements.overlay.addEventListener('touchstart', this.onActivity, { passive: true })
    this.elements.overlay.addEventListener('touchmove', this.onActivity, { passive: true })
    this.elements.overlay.addEventListener('touchstart', this.onTouchStart, { passive: true })
    this.elements.overlay.addEventListener('touchend', this.onTouchEnd, { passive: true })
    window.addEventListener('language-changed', this.onLanguageChanged)
  }

  private onActivity = (): void => {
    if (this.isOpen) this.idleTimer.start()
  }

  private onBackdropClick = (e: MouseEvent): void => {
    const target = e.target as HTMLElement
    const interactive = target.closest(
      '.lightbox-img-wrap, .lightbox-btn, .lightbox-close, .lightbox-info-stack, .lightbox-counter, .lightbox-kb-hints'
    )
    if (!interactive) this.close()
  }

  private onOverlayWheel = (e: WheelEvent): void => {
    if (!this.isOpen) return
    e.preventDefault()
  }

  private onOverlayTouchMove = (e: TouchEvent): void => {
    if (!this.isOpen) return
    e.preventDefault()
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this.isOpen) return
    this.onActivity()
    if (e.key === 'Escape') this.close()
    if (e.key === 'ArrowLeft') this.navigate(-1)
    if (e.key === 'ArrowRight') this.navigate(1)
  }

  private onTouchStart = (e: TouchEvent): void => {
    this.touchStartX = e.touches[0].clientX
  }

  private onTouchEnd = (e: TouchEvent): void => {
    if (this.zoomPan.zoomed) return
    const dx = e.changedTouches[0].clientX - this.touchStartX
    if (Math.abs(dx) > 50) this.navigate(dx < 0 ? 1 : -1)
  }

  private onLanguageChanged = (): void => {
    renderKeyboardHints(this.elements)
    const artwork = this.list[this.currentIndex]
    if (this.isOpen && artwork) renderArtworkMetadata(this.elements, artwork)
  }

  private navigate(delta: number): void {
    const next = (this.currentIndex + delta + this.list.length) % this.list.length
    this.showAt(next)
    this.onActivity()
  }

  private showAt(index: number): void {
    this.currentIndex = index
    const artwork = this.list[index]

    this.zoomPan.resetZoom()
    this.elements.img.classList.add('is-loading')
    this.elements.img.alt = getLocalized(artwork.title)

    const tmp = new Image()
    tmp.onload = () => {
      this.elements.img.src = tmp.src
      this.elements.img.classList.remove('is-loading')
    }
    tmp.src = artwork.url

    renderArtworkMetadata(this.elements, artwork)
    this.elements.counter.textContent = `${index + 1} / ${this.list.length}`

    const multi = this.list.length > 1
    this.elements.prevBtn.style.display = multi ? '' : 'none'
    this.elements.nextBtn.style.display = multi ? '' : 'none'
    renderExternalLinks(this.elements, artwork)
  }

  private toggleDetails(): void {
    this.isExpanded = !this.isExpanded
    this.elements.details.classList.toggle('is-expanded', this.isExpanded)
    this.onActivity()
  }

  open(id: string, list: Artwork[]): void {
    this.list = list
    const idx = list.findIndex(a => a.id === id)
    this.currentIndex = idx >= 0 ? idx : 0
    const wasOpen = this.isOpen

    this.isExpanded = false
    this.elements.details.classList.remove('is-expanded')

    this.isOpen = true
    this.elements.overlay.classList.add('is-open')
    if (!wasOpen) this.scrollLock.lock()

    this.showAt(this.currentIndex)
    this.idleTimer.start()
  }

  close(): void {
    if (!this.isOpen) return

    this.isOpen = false
    this.elements.overlay.classList.remove('is-open')
    this.scrollLock.unlock()
    this.zoomPan.resetZoom()
    this.idleTimer.stop()
  }

  destroy(): void {
    this.close()
    this.idleTimer.stop()
    this.zoomPan.destroy()
    document.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('language-changed', this.onLanguageChanged)
    this.elements.overlay.remove()
  }
}

let _lightbox: LightboxManager | null = null

function getLightbox(): LightboxManager {
  if (!_lightbox) _lightbox = new LightboxManager()
  return _lightbox
}

export function openLightbox(id: string, list: Artwork[]): void {
  getLightbox().open(id, list)
}

export function closeLightbox(): void {
  getLightbox().close()
}

export function __resetLightboxForTests(): void {
  _lightbox?.destroy()
  _lightbox = null
}

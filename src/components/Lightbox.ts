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

import type { Artwork } from '../data/artworks.ts'
import { getPlatformIcon } from '../utils/platform.ts'

// Idle timeout in milliseconds
const IDLE_TIMEOUT_MS = 3000

class LightboxManager {
  private overlay:    HTMLElement
  private imgWrap:    HTMLElement
  private img:        HTMLImageElement
  private prevBtn:    HTMLButtonElement
  private nextBtn:    HTMLButtonElement
  private closeBtn:   HTMLButtonElement
  private details:    HTMLElement
  private titleEl:    HTMLElement
  private descEl:     HTMLElement
  private dateEl:     HTMLElement
  private counter:    HTMLElement
  private extLinksContainer: HTMLElement

  private list:         Artwork[] = []
  private currentIndex  = 0
  private isOpen        = false
  private isExpanded    = false
  private isZoomed      = false
  private idleTimer:    ReturnType<typeof setTimeout> | null = null

  constructor() {
    this.overlay    = this.buildOverlay()
    this.imgWrap    = this.overlay.querySelector('.lightbox-img-wrap')!
    this.img        = this.overlay.querySelector('.lightbox-img')!
    this.prevBtn    = this.overlay.querySelector('.lightbox-prev')!
    this.nextBtn    = this.overlay.querySelector('.lightbox-next')!
    this.closeBtn   = this.overlay.querySelector('.lightbox-close')!
    this.details    = this.overlay.querySelector('.lightbox-details')!
    this.titleEl    = this.overlay.querySelector('.lightbox-title')!
    this.descEl     = this.overlay.querySelector('.lightbox-desc')!
    this.dateEl     = this.overlay.querySelector('.lightbox-date')!
    this.counter    = this.overlay.querySelector('.lightbox-counter')!
    this.extLinksContainer = this.overlay.querySelector('.lightbox-ext-links')!

    document.body.appendChild(this.overlay)
    this.bindEvents()
  }

  // ── DOM builder ────────────────────────────────────────────────────────
  private buildOverlay(): HTMLElement {
    const el = document.createElement('div')
    el.className = 'lightbox-overlay'
    el.id = 'lightbox-overlay'
    el.setAttribute('role', 'dialog')
    el.setAttribute('aria-modal', 'true')
    el.setAttribute('aria-label', 'Image viewer')

    el.innerHTML = `
      <!-- Counter -->
      <span class="lightbox-counter" aria-live="polite"></span>

      <!-- Close -->
      <button class="lightbox-close" aria-label="Close lightbox">
        <i class="fa-solid fa-xmark" aria-hidden="true"></i>
      </button>

      <!-- Stage -->
      <div class="lightbox-stage">
        <button class="lightbox-btn lightbox-prev" aria-label="Previous image">
          <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
        </button>

        <div class="lightbox-img-wrap">
          <img class="lightbox-img is-loading" src="" alt="" draggable="false" />
        </div>

        <button class="lightbox-btn lightbox-next" aria-label="Next image">
          <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
        </button>
      </div>

      <!-- External link buttons container (above details, bottom-left) -->
      <div class="lightbox-ext-links" aria-label="External links"></div>

      <!-- Details panel (bottom-left) -->
      <div class="lightbox-details" role="group" aria-label="Image details">
        <div class="lightbox-details-header">
          <span class="lightbox-title"></span>
          <i class="fa-solid fa-chevron-up lightbox-chevron" aria-hidden="true"></i>
        </div>
        <div class="lightbox-details-body">
          <div class="lightbox-details-body-inner">
            <p class="lightbox-desc"></p>
            <span class="lightbox-date"></span>
          </div>
        </div>
      </div>

      <!-- Keyboard hints (bottom-right, desktop only) -->
      <div class="lightbox-kb-hints" aria-hidden="true">
        <div class="lightbox-kb-hint">
          <span class="lightbox-key"><i class="fa-solid fa-arrow-left"></i></span>
          <span class="lightbox-key"><i class="fa-solid fa-arrow-right"></i></span>
          <span>Navigate</span>
        </div>
        <div class="lightbox-kb-hint">
          <span class="lightbox-key">Esc</span>
          <span>Close</span>
        </div>
        <div class="lightbox-kb-hint">
          <span class="lightbox-key"><i class="fa-solid fa-computer-mouse"></i></span>
          <span>Zoom</span>
        </div>
      </div>
    `
    return el
  }

  // ── Idle management ────────────────────────────────────────────────────
  private startIdleTimer(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer)
    this.overlay.classList.remove('is-idle')
    this.idleTimer = setTimeout(() => {
      if (this.isOpen) this.overlay.classList.add('is-idle')
    }, IDLE_TIMEOUT_MS)
  }

  private stopIdleTimer(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer)
    this.idleTimer = null
    this.overlay.classList.remove('is-idle')
  }

  private onActivity = (): void => {
    if (this.isOpen) this.startIdleTimer()
  }

  // ── Event binding ──────────────────────────────────────────────────────
  private bindEvents(): void {
    // Close on backdrop click
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close()
    })

    this.closeBtn.addEventListener('click', () => this.close())
    this.prevBtn.addEventListener('click', () => this.navigate(-1))
    this.nextBtn.addEventListener('click', () => this.navigate(1))

    // Image zoom
    this.imgWrap.addEventListener('click', () => this.toggleZoom())

    // Details panel toggle
    this.details.addEventListener('click', () => this.toggleDetails())

    // Keyboard
    document.addEventListener('keydown', (e) => {
      if (!this.isOpen) return
      this.onActivity()
      if (e.key === 'Escape')     this.close()
      if (e.key === 'ArrowLeft')  this.navigate(-1)
      if (e.key === 'ArrowRight') this.navigate(1)
    })

    // Activity detection for idle fade
    this.overlay.addEventListener('mousemove',   this.onActivity)
    this.overlay.addEventListener('mousedown',   this.onActivity)
    this.overlay.addEventListener('touchstart',  this.onActivity, { passive: true })
    this.overlay.addEventListener('touchmove',   this.onActivity, { passive: true })

    // Touch swipe
    let touchStartX = 0
    this.overlay.addEventListener('touchstart', (e) => {
      touchStartX = e.touches[0].clientX
    }, { passive: true })
    this.overlay.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX
      if (Math.abs(dx) > 50) this.navigate(dx < 0 ? 1 : -1)
    }, { passive: true })
  }

  // ── Navigation ─────────────────────────────────────────────────────────
  private navigate(delta: number): void {
    const next = (this.currentIndex + delta + this.list.length) % this.list.length
    this.showAt(next)
    this.onActivity()
  }

  private showAt(index: number): void {
    this.currentIndex = index
    const aw = this.list[index]

    // Reset zoom
    this.isZoomed = false
    this.imgWrap.classList.remove('is-zoomed')

    // Load image
    this.img.classList.add('is-loading')
    this.img.alt = aw.title

    const tmp = new Image()
    tmp.onload = () => {
      this.img.src = tmp.src
      this.img.classList.remove('is-loading')
    }
    tmp.src = aw.url

    // Metadata
    this.titleEl.textContent = aw.title
    this.descEl.textContent  = aw.description
    this.dateEl.textContent  = new Date(aw.date).toLocaleDateString(undefined, {
      year: 'numeric', month: 'long', day: 'numeric',
    })

    this.counter.textContent = `${index + 1} / ${this.list.length}`

    // Arrow visibility
    const multi = this.list.length > 1
    this.prevBtn.style.display = multi ? '' : 'none'
    this.nextBtn.style.display = multi ? '' : 'none'

    // External link buttons
    this.extLinksContainer.innerHTML = ''
    if (aw.externalUrl) {
      const urls = Array.isArray(aw.externalUrl) ? aw.externalUrl : [aw.externalUrl]
      urls.forEach(url => {
        const a = document.createElement('a')
        a.className = 'lightbox-ext-link'
        a.href = url
        a.target = '_blank'
        a.rel = 'noopener noreferrer'
        a.setAttribute('aria-label', 'Open external link')
        a.innerHTML = `<i class="${getPlatformIcon(url)}" aria-hidden="true"></i>`
        this.extLinksContainer.appendChild(a)
      })
      this.extLinksContainer.style.display = ''
    } else {
      this.extLinksContainer.style.display = 'none'
    }
  }

  // ── Zoom ───────────────────────────────────────────────────────────────
  private toggleZoom(): void {
    this.isZoomed = !this.isZoomed
    this.imgWrap.classList.toggle('is-zoomed', this.isZoomed)
    this.onActivity()
  }

  // ── Details panel ──────────────────────────────────────────────────────
  private toggleDetails(): void {
    this.isExpanded = !this.isExpanded
    this.details.classList.toggle('is-expanded', this.isExpanded)
    this.onActivity()
  }

  // ── Open / Close ───────────────────────────────────────────────────────
  open(id: string, list: Artwork[]): void {
    this.list = list
    const idx = list.findIndex(a => a.id === id)
    this.currentIndex = idx >= 0 ? idx : 0

    // Reset panel state
    this.isExpanded = false
    this.details.classList.remove('is-expanded')

    this.isOpen = true
    this.overlay.classList.add('is-open')
    document.body.style.overflow = 'hidden'

    this.showAt(this.currentIndex)
    this.startIdleTimer()
  }

  close(): void {
    this.isOpen = false
    this.overlay.classList.remove('is-open')
    document.body.style.overflow = ''

    this.isZoomed = false
    this.imgWrap.classList.remove('is-zoomed')
    this.stopIdleTimer()
  }
}

// ── Singleton ──────────────────────────────────────────────────────────────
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

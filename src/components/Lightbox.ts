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
import { getLocalized, getLang } from '../data/i18n.ts'

import keyArrowLeft from '../assets/icons/key/Keyboard_Arrow_Left.webp'
import keyArrowRight from '../assets/icons/key/Keyboard_Arrow_Right.webp'
import keyEsc from '../assets/icons/key/Keyboard_Esc.webp'
import keyMouseLeft from '../assets/icons/key/Mouse_Key_1_Left.webp'

// Idle timeout in milliseconds
const IDLE_TIMEOUT_MS = 3000
const ZOOM_SCALE = 2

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
  private hintNav:    HTMLElement
  private hintClose:  HTMLElement
  private hintZoom:   HTMLElement

  private list:         Artwork[] = []
  private currentIndex  = 0
  private isOpen        = false
  private isExpanded    = false
  private isZoomed      = false
  private panX          = 0
  private panY          = 0
  private isPanning     = false
  private didPan        = false
  private suppressZoomClick = false
  private panPointerId  = -1
  private panStartX     = 0
  private panStartY     = 0
  private panOriginX    = 0
  private panOriginY    = 0
  private scrollYBeforeOpen = 0
  private wheelPanTimer: ReturnType<typeof setTimeout> | null = null
  private idleTimer:    ReturnType<typeof setTimeout> | null = null
  private touchStartX   = 0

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
    this.hintNav    = this.overlay.querySelector('.lightbox-hint-nav')!
    this.hintClose  = this.overlay.querySelector('.lightbox-hint-close')!
    this.hintZoom   = this.overlay.querySelector('.lightbox-hint-zoom')!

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

      <!-- Bottom-left info stack. External links stay above the details panel. -->
      <div class="lightbox-info-stack">
        <div class="lightbox-ext-links" aria-label="External links"></div>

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
      </div>

      <!-- Keyboard hints (bottom-right, desktop only) -->
      <div class="lightbox-kb-hints" aria-hidden="true">
        <div class="lightbox-kb-hint">
          <span class="lightbox-key"><img src="${keyArrowLeft}" alt="←" class="lightbox-key-icon"></span>
          <span class="lightbox-key"><img src="${keyArrowRight}" alt="→" class="lightbox-key-icon"></span>
          <span class="lightbox-hint-nav">${getLang() === 'zh' ? '切换图片' : 'Navigate'}</span>
        </div>
        <div class="lightbox-kb-hint">
          <span class="lightbox-key"><img src="${keyEsc}" alt="Esc" class="lightbox-key-icon"></span>
          <span class="lightbox-hint-close">${getLang() === 'zh' ? '关闭灯箱' : 'Close'}</span>
        </div>
        <div class="lightbox-kb-hint">
          <span class="lightbox-key"><img src="${keyMouseLeft}" alt="Click" class="lightbox-key-icon"></span>
          <span class="lightbox-hint-zoom">${getLang() === 'zh' ? '缩放图片' : 'Zoom'}</span>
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
    if (e.key === 'Escape')     this.close()
    if (e.key === 'ArrowLeft')  this.navigate(-1)
    if (e.key === 'ArrowRight') this.navigate(1)
  }

  private onTouchStart = (e: TouchEvent): void => {
    this.touchStartX = e.touches[0].clientX
  }

  private onTouchEnd = (e: TouchEvent): void => {
    if (this.isZoomed) return
    const dx = e.changedTouches[0].clientX - this.touchStartX
    if (Math.abs(dx) > 50) this.navigate(dx < 0 ? 1 : -1)
  }

  private onLanguageChanged = (): void => {
    const lang = getLang()
    this.hintNav.textContent = lang === 'zh' ? '切换图片' : 'Navigate'
    this.hintClose.textContent = lang === 'zh' ? '关闭灯箱' : 'Close'
    this.hintZoom.textContent = lang === 'zh' ? '缩放图片' : 'Zoom'

    if (this.isOpen && this.list[this.currentIndex]) {
      const aw = this.list[this.currentIndex]
      this.titleEl.textContent = getLocalized(aw.title)
      this.descEl.textContent  = getLocalized(aw.description)
      this.img.alt = getLocalized(aw.title)
      this.dateEl.textContent  = new Date(aw.date).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US', {
        year: 'numeric', month: 'long', day: 'numeric',
      })
    }
  }

  // ── Event binding ──────────────────────────────────────────────────────
  private bindEvents(): void {
    // Close when clicking the empty backdrop/stage, but keep controls interactive.
    this.overlay.addEventListener('click', this.onBackdropClick)

    // Never let wheel/touch scrolling leak to the page behind the lightbox.
    this.overlay.addEventListener('wheel', this.onOverlayWheel, { passive: false })
    this.overlay.addEventListener('touchmove', this.onOverlayTouchMove, { passive: false })

    this.closeBtn.addEventListener('click', () => this.close())
    this.prevBtn.addEventListener('click', () => this.navigate(-1))
    this.nextBtn.addEventListener('click', () => this.navigate(1))

    // Image zoom
    this.imgWrap.addEventListener('click', (e) => {
      if (this.suppressZoomClick) {
        e.preventDefault()
        e.stopPropagation()
        this.suppressZoomClick = false
        return
      }
      this.toggleZoom()
    })
    this.imgWrap.addEventListener('wheel', this.onZoomPan, { passive: false })
    this.imgWrap.addEventListener('pointerdown', this.onPanStart)
    this.imgWrap.addEventListener('pointermove', this.onPanMove)
    this.imgWrap.addEventListener('pointerup', this.onPanEnd)
    this.imgWrap.addEventListener('pointercancel', this.onPanEnd)

    // Details panel toggle
    this.details.addEventListener('click', () => this.toggleDetails())

    // Keyboard
    document.addEventListener('keydown', this.onKeyDown)

    // Activity detection for idle fade
    this.overlay.addEventListener('mousemove',   this.onActivity)
    this.overlay.addEventListener('mousedown',   this.onActivity)
    this.overlay.addEventListener('touchstart',  this.onActivity, { passive: true })
    this.overlay.addEventListener('touchmove',   this.onActivity, { passive: true })

    // Touch swipe
    this.overlay.addEventListener('touchstart', this.onTouchStart, { passive: true })
    this.overlay.addEventListener('touchend', this.onTouchEnd, { passive: true })

    // Language switch
    window.addEventListener('language-changed', this.onLanguageChanged)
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
    this.resetPan()

    // Load image
    this.img.classList.add('is-loading')
    this.img.alt = getLocalized(aw.title)

    const tmp = new Image()
    tmp.onload = () => {
      this.img.src = tmp.src
      this.img.classList.remove('is-loading')
    }
    tmp.src = aw.url

    // Metadata
    this.titleEl.textContent = getLocalized(aw.title)
    this.descEl.textContent  = getLocalized(aw.description)
    this.dateEl.textContent  = new Date(aw.date).toLocaleDateString(getLang() === 'zh' ? 'zh-CN' : 'en-US', {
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
    if (!this.isZoomed) this.resetPan()
    this.applyImageTransform()
    this.onActivity()
  }

  private resetPan(): void {
    this.panX = 0
    this.panY = 0
    this.isPanning = false
    this.didPan = false
    this.suppressZoomClick = false
    this.panPointerId = -1
    this.imgWrap.classList.remove('is-panning')
    this.stopWheelPan()
    this.applyImageTransform()
  }

  private applyImageTransform(): void {
    if (!this.isZoomed) {
      this.img.style.transform = ''
      return
    }

    this.clampPan()
    this.img.style.transform = `translate3d(${this.panX}px, ${this.panY}px, 0) scale(${ZOOM_SCALE})`
  }

  private clampPan(): void {
    const baseWidth = this.img.clientWidth
    const baseHeight = this.img.clientHeight
    const maxX = Math.max(0, (baseWidth * ZOOM_SCALE - window.innerWidth) / 2)
    const maxY = Math.max(0, (baseHeight * ZOOM_SCALE - window.innerHeight) / 2)

    this.panX = Math.max(-maxX, Math.min(maxX, this.panX))
    this.panY = Math.max(-maxY, Math.min(maxY, this.panY))
  }

  private onZoomPan = (e: WheelEvent): void => {
    if (!this.isOpen || !this.isZoomed) return

    e.preventDefault()
    e.stopPropagation()

    this.panX -= e.deltaX
    this.panY -= e.deltaY
    this.startWheelPan()
    this.applyImageTransform()
    this.onActivity()
  }

  private startWheelPan(): void {
    this.imgWrap.classList.add('is-wheel-panning')
    if (this.wheelPanTimer) clearTimeout(this.wheelPanTimer)
    this.wheelPanTimer = setTimeout(() => {
      this.stopWheelPan()
    }, 90)
  }

  private stopWheelPan(): void {
    if (this.wheelPanTimer) clearTimeout(this.wheelPanTimer)
    this.wheelPanTimer = null
    this.imgWrap.classList.remove('is-wheel-panning')
  }

  private onPanStart = (e: PointerEvent): void => {
    if (!this.isOpen || !this.isZoomed || e.button !== 0) return

    e.preventDefault()
    e.stopPropagation()

    this.isPanning = true
    this.didPan = false
    this.panPointerId = e.pointerId
    this.panStartX = e.clientX
    this.panStartY = e.clientY
    this.panOriginX = this.panX
    this.panOriginY = this.panY
    this.imgWrap.classList.add('is-panning')
    this.imgWrap.setPointerCapture(e.pointerId)
    this.onActivity()
  }

  private onPanMove = (e: PointerEvent): void => {
    if (!this.isPanning || e.pointerId !== this.panPointerId) return

    e.preventDefault()
    e.stopPropagation()

    const dx = e.clientX - this.panStartX
    const dy = e.clientY - this.panStartY
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) this.didPan = true

    this.panX = this.panOriginX + dx
    this.panY = this.panOriginY + dy
    this.applyImageTransform()
    this.onActivity()
  }

  private onPanEnd = (e: PointerEvent): void => {
    if (!this.isPanning || e.pointerId !== this.panPointerId) return

    e.preventDefault()
    e.stopPropagation()

    this.isPanning = false
    this.panPointerId = -1
    this.imgWrap.classList.remove('is-panning')
    if (this.didPan) this.suppressZoomClick = true

    if (this.imgWrap.hasPointerCapture(e.pointerId)) {
      this.imgWrap.releasePointerCapture(e.pointerId)
    }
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
    const wasOpen = this.isOpen

    // Reset panel state
    this.isExpanded = false
    this.details.classList.remove('is-expanded')

    this.isOpen = true
    this.overlay.classList.add('is-open')
    if (!wasOpen) this.lockPageScroll()

    this.showAt(this.currentIndex)
    this.startIdleTimer()
  }

  close(): void {
    if (!this.isOpen) return

    this.isOpen = false
    this.overlay.classList.remove('is-open')
    this.unlockPageScroll()

    this.isZoomed = false
    this.imgWrap.classList.remove('is-zoomed')
    this.resetPan()
    this.stopIdleTimer()
  }

  private lockPageScroll(): void {
    this.scrollYBeforeOpen = window.scrollY
    document.documentElement.style.scrollBehavior = 'auto'
    document.body.style.position = 'fixed'
    document.body.style.top = `-${this.scrollYBeforeOpen}px`
    document.body.style.left = '0'
    document.body.style.right = '0'
    document.body.style.width = '100%'
    document.body.style.overflow = 'hidden'
  }

  private unlockPageScroll(): void {
    document.body.style.position = ''
    document.body.style.top = ''
    document.body.style.left = ''
    document.body.style.right = ''
    document.body.style.width = ''
    document.body.style.overflow = ''
    window.scrollTo(0, this.scrollYBeforeOpen)
    document.documentElement.style.scrollBehavior = ''
  }

  destroy(): void {
    this.close()
    this.stopIdleTimer()
    this.stopWheelPan()
    document.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('language-changed', this.onLanguageChanged)
    this.overlay.remove()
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

export function __resetLightboxForTests(): void {
  _lightbox?.destroy()
  _lightbox = null
}

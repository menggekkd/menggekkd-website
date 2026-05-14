/**
 * WorkProcessView — TypeScript Embedded Module
 * ─────────────────────────────────────────────────────────────────────────────
 * Slider design matches the original work-process-view repo (dark thumb +
 * gradient track). Track uses 200%-wide gradient / backgroundPosition sync
 * for pixel-perfect fill alignment — no separate fill element needed.
 *
 * Clicking the image area (not the slider track) calls onLayerClick so the
 * host page can open a lightbox with the process images.
 */

// ── Interfaces ────────────────────────────────────────────────────────────────

import { type LocalizedString, getLocalized } from '../data/i18n.ts'

export interface IProcessLayer {
  imageUrl: string
  label: LocalizedString
  zIndex: number
}

export interface IWorkProcessConfig {
  container: HTMLElement
  layers: IProcessLayer[]
  /** Called when user clicks on the image area (not the slider). */
  onLayerClick?: (clicked: IProcessLayer, all: IProcessLayer[]) => void
}

// ── Overlay icon SVG (top-left badge) ─────────────────────────────────────────
const ICON_SVG = `<svg width="20" height="20" viewBox="0 0 400 400" fill="none"
  xmlns="http://www.w3.org/2000/svg">
  <path d="M185 15C185 6.71574 191.716 0 200 0C208.284 0 215 6.71573 215 15V385
    C215 393.284 208.284 400 200 400C191.716 400 185 393.284 185 385V15Z" fill="#EEE"/>
  <path d="M271 50C259.799 50 254.198 50 249.92 52.18C246.157 54.097 243.097 57.157
    241.18 60.92C239 65.198 239 70.799 239 82V139.835C239 145.627 239.289 147.51
    239.289 147.51C239.545 149.183 239.971 150.825 240.559 152.411C241.221 154.197
    242.158 155.885 244.034 159.261L332.286 318.115C334.458 322.025 335.544 323.98
    335.358 325.58C335.194 326.976 334.451 328.239 333.31 329.06C332.002 330 329.766
    330 325.293 330H249C243.477 330 239 334.477 239 340C239 345.523 243.477 350 249
    350H352C366.701 350 374.971 350 381.108 347.809C389.265 343.854 393.854 339.265
    396.73 333.62C400 327.202 400 318.802 400 302V98C400 81.198 400 72.798 396.73
    66.38C393.854 60.735 389.265 56.146 383.62 53.27C377.202 50 368.802 50 352 50H271Z"
    fill="#EEE"/>
  <path d="M151 350C156.523 350 161 345.523 161 340V181.073C161 171.964 161 167.41
    159.518 165.943C158.24 164.677 156.382 164.196 154.65 164.681C152.642 165.244
    150.43 169.226 146.007 177.188L67.4784 318.539C65.4606 322.171 64.4517 323.987
    63.1026 325.391C61.195 327.377 58.7776 328.8 56.1154 329.503C54.2325 330 52.155
    330 48 330C39.2692 330 33.924 329.984 29.9248 329.657C24.2319 329.192 20.8409
    326.172 20.3428 320.075C20.016 316.076 20 310.731 20 302V98C20 89.269 20.016
    83.924 20.3428 79.9248C20.8397 73.843 24.1454 70.815 29.9248 70.3428C33.924
    70.016 39.269 70 48 70H151C156.523 70 161 65.523 161 60C161 54.477 156.523 50
    151 50H47.9958C31.197 50 22.797 50 16.38 53.27C10.572 56.314 5.855 61.082 2.973
    66.988C0 73.331 0 81.724 0 98V302C0 318.799 0 327.203 3.27 333.62C6.311 339.423
    11.098 344.153 16.988 347.027C23.331 350 31.724 350 48 350H151Z" fill="#EEE"/>
</svg>`

// ── Core class ────────────────────────────────────────────────────────────────

export class WorkProcessView {
  private readonly config:   IWorkProcessConfig
  private readonly sorted:   IProcessLayer[]
  private root!:             HTMLElement
  private layerEls:          HTMLElement[] = []
  private labelEl!:          HTMLElement
  private track!:            HTMLElement
  private thumb!:            HTMLElement
  private value              = 0
  private isDragging         = false
  private clickSuppressed    = false // true if pointer moved > threshold during drag
  private pointerDownX       = 0

  private _onPointerDown!: (e: PointerEvent) => void
  private _onPointerMove!: (e: PointerEvent) => void
  private _onPointerUp!:   (e: PointerEvent) => void
  private _onRootClick!:   (e: MouseEvent) => void

  constructor(config: IWorkProcessConfig) {
    if (!config.layers.length) throw new Error('[WorkProcessView] layers must not be empty')
    this.config = config
    this.sorted = [...config.layers].sort((a, b) => a.zIndex - b.zIndex)
    this.init()
  }

  // ── Init ────────────────────────────────────────────────────────────────────
  private init(): void {
    this.buildDOM()
    this.bindEvents()
    this.setValue(100)
    // clientWidth may be 0 at construction time if the host isn't laid out yet.
    // Re-sync after the first paint so the thumb lands at the correct edge-safe position.
    requestAnimationFrame(() => this.updateSlider())
  }

  // ── DOM ─────────────────────────────────────────────────────────────────────
  private buildDOM(): void {
    this.root = document.createElement('div')
    this.root.className = 'embed-work-process'

    // Image layers
    this.sorted.forEach(layer => {
      const wrap = document.createElement('div')
      wrap.className = 'ewp-layer'
      wrap.style.zIndex = String(layer.zIndex)

      const img = document.createElement('img')
      img.src = layer.imageUrl
      img.alt = getLocalized(layer.label)
      img.draggable = false
      img.loading = 'lazy'
      img.decoding = 'async'
      wrap.appendChild(img)

      this.root.appendChild(wrap)
      this.layerEls.push(wrap)
    })

    // Icon badge (top-left)
    const icon = document.createElement('div')
    icon.className = 'ewp-icon'
    icon.setAttribute('aria-hidden', 'true')
    icon.innerHTML = ICON_SVG
    this.root.appendChild(icon)

    // Stage label (top-right)
    this.labelEl = document.createElement('div')
    this.labelEl.className = 'ewp-label'
    this.labelEl.setAttribute('aria-live', 'polite')
    this.root.appendChild(this.labelEl)

    // Slider track (no fill child — gradient handles fill visually)
    this.track = document.createElement('div')
    this.track.className = 'ewp-track'
    this.track.setAttribute('role', 'slider')
    this.track.setAttribute('aria-valuemin', '0')
    this.track.setAttribute('aria-valuemax', '100')
    this.track.setAttribute('tabindex', '0')

    // Thumb (positioned inside track)
    this.thumb = document.createElement('div')
    this.thumb.className = 'ewp-thumb'
    this.track.appendChild(this.thumb)
    this.root.appendChild(this.track)

    this.config.container.innerHTML = ''
    this.config.container.appendChild(this.root)
  }

  // ── Events ──────────────────────────────────────────────────────────────────
  private bindEvents(): void {
    this._onPointerDown = this.onPointerDown.bind(this)
    this._onPointerMove = this.onPointerMove.bind(this)
    this._onPointerUp   = this.onPointerUp.bind(this)
    this._onRootClick   = this.onRootClick.bind(this)

    // Both track and thumb can initiate dragging
    this.track.addEventListener('pointerdown', this._onPointerDown)
    this.thumb.addEventListener('pointerdown', this._onPointerDown)

    // Keyboard on track
    this.track.addEventListener('keydown', (e: KeyboardEvent) => {
      const step = 100 / Math.max(1, this.sorted.length - 1)
      if (e.key === 'ArrowRight') this.setValue(this.value + step)
      if (e.key === 'ArrowLeft')  this.setValue(this.value - step)
    })

    // Click on image area → lightbox
    if (this.config.onLayerClick) {
      this.root.addEventListener('click', this._onRootClick)
    }
  }

  private onPointerDown(e: PointerEvent): void {
    e.preventDefault()
    e.stopPropagation() // don't fire root click from track area
    this.isDragging = true
    this.clickSuppressed = false
    this.pointerDownX = e.clientX
    this.root.classList.add('ewp-is-dragging')

    this.track.setPointerCapture(e.pointerId)
    this.track.addEventListener('pointermove', this._onPointerMove)
    this.track.addEventListener('pointerup',   this._onPointerUp)
    this.track.addEventListener('pointercancel', this._onPointerUp)

    this.setValue(this.getValueFromPointer(e))
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.isDragging) return
    e.preventDefault()
    if (Math.abs(e.clientX - this.pointerDownX) > 5) this.clickSuppressed = true
    this.setValue(this.getValueFromPointer(e))
  }

  private onPointerUp(e: PointerEvent): void {
    this.isDragging = false
    this.root.classList.remove('ewp-is-dragging')
    this.track.releasePointerCapture(e.pointerId)
    this.track.removeEventListener('pointermove', this._onPointerMove)
    this.track.removeEventListener('pointerup',   this._onPointerUp)
    this.track.removeEventListener('pointercancel', this._onPointerUp)
  }

  private onRootClick(e: MouseEvent): void {
    // Ignore clicks that originated from the slider track
    if ((e.target as Element).closest('.ewp-track')) return
    if (this.clickSuppressed) return
    const layer = this.currentLayer()
    this.config.onLayerClick!(layer, this.sorted)
  }

  // ── Helpers ─────────────────────────────────────────────────────────────────
  /** Half the thumb diameter in px — used for edge-safe positioning. */
  private readonly THUMB_R = 15

  /**
   * Map pointer X → logical value [0, 100] using the same effective range
   * [THUMB_R, trackWidth - THUMB_R] as updateSlider(), so dragging to either
   * extreme gives exactly 0 or 100.
   */
  private getValueFromPointer(e: PointerEvent): number {
    const rect   = this.track.getBoundingClientRect()
    const usable = rect.width - 2 * this.THUMB_R
    if (usable <= 0) return 0
    const relX = e.clientX - rect.left - this.THUMB_R
    return Math.max(0, Math.min(100, (relX / usable) * 100))
  }


  private setValue(v: number): void {
    this.value = Math.max(0, Math.min(100, v))
    this.updateLayers()
    this.updateSlider()
  }

  /** Current dominant layer (the one whose label is shown). */
  private currentLayer(): IProcessLayer {
    const n = this.sorted.length
    let idx = Math.floor(this.value / (100 / n))
    if (idx >= n) idx = n - 1
    return this.sorted[idx]
  }

  // ── Layer opacity (original algorithm) ──────────────────────────────────────
  private updateLayers(): void {
    const n    = this.sorted.length
    const step = n > 1 ? 100 / (n - 1) : 100

    this.layerEls.forEach((el, i) => {
      const min = step * (i - 1)
      const max = step * i
      let opacity: number

      if (this.value < min) {
        opacity = 0
      } else if (this.value >= min && this.value <= max) {
        opacity = step === 0 ? 1 : (this.value - min) / step
      } else {
        opacity = 1
      }

      el.style.opacity = String(Math.round(opacity * 1000) / 1000)
    })

    this.labelEl.textContent = getLocalized(this.currentLayer().label)
    this.track.setAttribute('aria-valuenow', String(Math.round(this.value)))
    this.track.setAttribute('aria-valuetext', getLocalized(this.currentLayer().label))
  }

  /**
   * Sync slider visuals.
   *
   * Thumb pixel position: maps value [0,100] → [THUMB_R, trackW - THUMB_R]
   * so the thumb EDGE is flush with the track edge at both extremes,
   * making it equidistant from the module border on the left and right.
   *
   * Gradient fill: uses the same computed percentage so fill and thumb
   * are always pixel-perfectly aligned.
   */
  private updateSlider(): void {
    const trackW = this.track.clientWidth
    let pct = this.value // fallback before first layout
    if (trackW > 0) {
      // Effective px position of thumb center
      const px  = this.THUMB_R + (this.value / 100) * (trackW - 2 * this.THUMB_R)
      pct = (px / trackW) * 100
    }
    this.thumb.style.left               = `${pct}%`
    this.track.style.backgroundPosition = `${100 - pct}% 0`
  }

  // ── Destroy ──────────────────────────────────────────────────────────────────
  destroy(): void {
    this.track.removeEventListener('pointerdown', this._onPointerDown)
    this.track.removeEventListener('pointermove', this._onPointerMove)
    this.track.removeEventListener('pointerup',   this._onPointerUp)
    this.track.removeEventListener('pointercancel', this._onPointerUp)
    if (this.config.onLayerClick) {
      this.root.removeEventListener('click', this._onRootClick)
    }
    this.config.container.innerHTML = ''
  }
}

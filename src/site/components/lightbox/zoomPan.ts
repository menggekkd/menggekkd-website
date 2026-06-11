import { ZOOM_SCALE } from './constants.ts'
import type { LightboxElements } from './dom.ts'

export class ZoomPanController {
  private readonly elements: LightboxElements
  private readonly isOpen: () => boolean
  private readonly onActivity: () => void
  private isZoomed = false
  private panX = 0
  private panY = 0
  private isPanning = false
  private didPan = false
  private suppressZoomClick = false
  private panPointerId = -1
  private panStartX = 0
  private panStartY = 0
  private panOriginX = 0
  private panOriginY = 0
  private wheelPanTimer: ReturnType<typeof setTimeout> | null = null

  constructor(
    elements: LightboxElements,
    isOpen: () => boolean,
    onActivity: () => void,
  ) {
    this.elements = elements
    this.isOpen = isOpen
    this.onActivity = onActivity
  }

  get zoomed(): boolean {
    return this.isZoomed
  }

  bind(): void {
    this.elements.imgWrap.addEventListener('click', this.onImageClick)
    this.elements.imgWrap.addEventListener('wheel', this.onZoomPan, { passive: false })
    this.elements.imgWrap.addEventListener('pointerdown', this.onPanStart)
    this.elements.imgWrap.addEventListener('pointermove', this.onPanMove)
    this.elements.imgWrap.addEventListener('pointerup', this.onPanEnd)
    this.elements.imgWrap.addEventListener('pointercancel', this.onPanEnd)
  }

  resetZoom(): void {
    this.isZoomed = false
    this.elements.imgWrap.classList.remove('is-zoomed')
    this.resetPan()
  }

  destroy(): void {
    this.stopWheelPan()
  }

  private onImageClick = (e: MouseEvent): void => {
    if (this.suppressZoomClick) {
      e.preventDefault()
      e.stopPropagation()
      this.suppressZoomClick = false
      return
    }
    this.toggleZoom()
  }

  private toggleZoom(): void {
    this.isZoomed = !this.isZoomed
    this.elements.imgWrap.classList.toggle('is-zoomed', this.isZoomed)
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
    this.elements.imgWrap.classList.remove('is-panning')
    this.stopWheelPan()
    this.applyImageTransform()
  }

  private applyImageTransform(): void {
    if (!this.isZoomed) {
      this.elements.img.style.transform = ''
      return
    }

    this.clampPan()
    this.elements.img.style.transform = `translate3d(${this.panX}px, ${this.panY}px, 0) scale(${ZOOM_SCALE})`
  }

  private clampPan(): void {
    const baseWidth = this.elements.img.clientWidth
    const baseHeight = this.elements.img.clientHeight
    const maxX = Math.max(0, (baseWidth * ZOOM_SCALE - window.innerWidth) / 2)
    const maxY = Math.max(0, (baseHeight * ZOOM_SCALE - window.innerHeight) / 2)

    this.panX = Math.max(-maxX, Math.min(maxX, this.panX))
    this.panY = Math.max(-maxY, Math.min(maxY, this.panY))
  }

  private onZoomPan = (e: WheelEvent): void => {
    if (!this.isOpen() || !this.isZoomed) return

    e.preventDefault()
    e.stopPropagation()

    this.panX -= e.deltaX
    this.panY -= e.deltaY
    this.startWheelPan()
    this.applyImageTransform()
    this.onActivity()
  }

  private startWheelPan(): void {
    this.elements.imgWrap.classList.add('is-wheel-panning')
    if (this.wheelPanTimer) clearTimeout(this.wheelPanTimer)
    this.wheelPanTimer = setTimeout(() => {
      this.stopWheelPan()
    }, 90)
  }

  private stopWheelPan(): void {
    if (this.wheelPanTimer) clearTimeout(this.wheelPanTimer)
    this.wheelPanTimer = null
    this.elements.imgWrap.classList.remove('is-wheel-panning')
  }

  private onPanStart = (e: PointerEvent): void => {
    if (!this.isOpen() || !this.isZoomed || e.button !== 0) return

    e.preventDefault()
    e.stopPropagation()

    this.isPanning = true
    this.didPan = false
    this.panPointerId = e.pointerId
    this.panStartX = e.clientX
    this.panStartY = e.clientY
    this.panOriginX = this.panX
    this.panOriginY = this.panY
    this.elements.imgWrap.classList.add('is-panning')
    this.elements.imgWrap.setPointerCapture(e.pointerId)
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
    this.elements.imgWrap.classList.remove('is-panning')
    if (this.didPan) this.suppressZoomClick = true

    if (this.elements.imgWrap.hasPointerCapture(e.pointerId)) {
      this.elements.imgWrap.releasePointerCapture(e.pointerId)
    }
    this.onActivity()
  }
}

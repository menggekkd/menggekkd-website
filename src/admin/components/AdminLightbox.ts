/**
 * AdminLightbox — Full-screen image viewer for the admin Image Hosting page
 * ─────────────────────────────────────────────────────────────────────────────
 * Supports: keyboard navigation, zoom (scroll), pan (drag), image info panel.
 *
 * Usage:
 *   import { openAdminLightbox } from './AdminLightbox.ts'
 *   openAdminLightbox(imageId, allImages)
 */

import type { ImageRecord } from '../utils/api.ts'
import { getLocalized } from '../../data/i18n.ts'

interface LightboxState {
  images: ImageRecord[]
  index: number
  scale: number
  panX: number
  panY: number
  dragging: boolean
  dragStartX: number
  dragStartY: number
  panStartX: number
  panStartY: number
}

let state: LightboxState | null = null
let overlay: HTMLElement | null = null

export function openAdminLightbox(images: ImageRecord[], startId: string): void {
  const idx = images.findIndex(i => i.id === startId)
  if (idx < 0) return

  state = { images, index: idx, scale: 1, panX: 0, panY: 0, dragging: false, dragStartX: 0, dragStartY: 0, panStartX: 0, panStartY: 0 }

  // ── Build overlay ──
  overlay = document.createElement('div')
  overlay.className = 'admin-lightbox'
  overlay.innerHTML = `
    <div class="admin-lightbox-bg"></div>
    <button class="admin-lightbox-close"><i class="fa-solid fa-xmark"></i></button>
    <button class="admin-lightbox-prev"><i class="fa-solid fa-chevron-left"></i></button>
    <button class="admin-lightbox-next"><i class="fa-solid fa-chevron-right"></i></button>
    <div class="admin-lightbox-img-wrap">
      <img src="" alt="" draggable="false" />
    </div>
    <div class="admin-lightbox-info"></div>
    <div class="admin-lightbox-counter"></div>
    <div class="admin-lightbox-toolbar">
      <button title="Zoom in" id="alb-zoomin"><i class="fa-solid fa-magnifying-glass-plus"></i></button>
      <button title="Zoom out" id="alb-zoomout"><i class="fa-solid fa-magnifying-glass-minus"></i></button>
      <button title="Reset" id="alb-reset"><i class="fa-solid fa-arrows-to-dot"></i></button>
      <button title="Copy URL" id="alb-copy"><i class="fa-solid fa-copy"></i></button>
    </div>`

  document.body.appendChild(overlay)
  document.body.style.overflow = 'hidden'

  bindEvents()
  render()
}

function bindEvents(): void {
  if (!overlay || !state) return

  overlay.querySelector('.admin-lightbox-close')!.addEventListener('click', close)
  overlay.querySelector('.admin-lightbox-bg')!.addEventListener('click', close)
  overlay.querySelector('.admin-lightbox-prev')!.addEventListener('click', () => { navigate(-1); render() })
  overlay.querySelector('.admin-lightbox-next')!.addEventListener('click', () => { navigate(1); render() })

  // Zoom buttons
  overlay.querySelector('#alb-zoomin')!.addEventListener('click', () => { zoom(0.25); render() })
  overlay.querySelector('#alb-zoomout')!.addEventListener('click', () => { zoom(-0.25); render() })
  overlay.querySelector('#alb-reset')!.addEventListener('click', () => { resetView(); render() })
  overlay.querySelector('#alb-copy')!.addEventListener('click', () => {
    if (!state) return
    const img = state.images[state.index]
    navigator.clipboard.writeText(img.webpUrl || img.url).catch(() => {})
  })

  // Scroll zoom
  const imgWrap = overlay.querySelector('.admin-lightbox-img-wrap')!
  imgWrap.addEventListener('wheel', (e) => {
    e.preventDefault()
    zoom((e as WheelEvent).deltaY < 0 ? 0.1 : -0.1)
    render()
  }, { passive: false })

  // Pan drag
  const img = imgWrap.querySelector('img')!
  img.addEventListener('mousedown', (e) => {
    if (!state || state.scale <= 1) return
    state.dragging = true
    state.dragStartX = e.clientX
    state.dragStartY = e.clientY
    state.panStartX = state.panX
    state.panStartY = state.panY
    e.preventDefault()
  })

  document.addEventListener('mousemove', (e) => {
    if (!state || !state.dragging) return
    state.panX = state.panStartX + (e.clientX - state.dragStartX)
    state.panY = state.panStartY + (e.clientY - state.dragStartY)
    render()
  })

  document.addEventListener('mouseup', () => {
    if (state) state.dragging = false
  })

  // Keyboard
  document.addEventListener('keydown', onKey)
}

function onKey(e: KeyboardEvent): void {
  if (!state) return
  switch (e.key) {
    case 'Escape': close(); break
    case 'ArrowLeft': navigate(-1); render(); break
    case 'ArrowRight': navigate(1); render(); break
    case '+': case '=': zoom(0.25); render(); break
    case '-': zoom(-0.25); render(); break
    case '0': resetView(); render(); break
  }
}

function navigate(dir: number): void {
  if (!state) return
  state.index = (state.index + dir + state.images.length) % state.images.length
  resetView()
}

function zoom(delta: number): void {
  if (!state) return
  state.scale = Math.max(0.25, Math.min(5, state.scale + delta))
  if (state.scale <= 1) { state.panX = 0; state.panY = 0 }
}

function resetView(): void {
  if (!state) return
  state.scale = 1; state.panX = 0; state.panY = 0
}

function render(): void {
  if (!overlay || !state) return
  const img = state.images[state.index]
  if (!img) return

  const imgEl = overlay.querySelector<HTMLImageElement>('.admin-lightbox-img-wrap img')!
  imgEl.src = img.webpUrl || img.url
  imgEl.alt = getLocalized(img.alt || '') || img.filename
  imgEl.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.scale})`
  imgEl.style.cursor = state.scale > 1 ? 'grab' : 'default'

  // Info panel
  const info = overlay.querySelector('.admin-lightbox-info')!
  info.innerHTML = `
    <div class="alb-info-name">${escHtml(img.filename)}</div>
    ${img.alt ? `<div class="alb-info-alt">${escHtml(getLocalized(img.alt))}</div>` : ''}
    ${img.description ? `<div class="alb-info-desc">${escHtml(getLocalized(img.description))}</div>` : ''}
    ${img.tags?.length ? `<div class="alb-info-tags">${img.tags.map(t => `<span class="alb-tag">#${escHtml(t)}</span>`).join(' ')}</div>` : ''}
    <div class="alb-info-dims">${img.width || '?'} × ${img.height || '?'} · ${img.aspectRatio ? img.aspectRatio.toFixed(2) : '?'}:1 · ${fmtSize(img.webpSize || img.size)}</div>`

  // Counter
  overlay.querySelector('.admin-lightbox-counter')!.textContent = `${state.index + 1} / ${state.images.length}`

  // Nav buttons visibility
  const prevBtn = overlay.querySelector<HTMLElement>('.admin-lightbox-prev')!
  const nextBtn = overlay.querySelector<HTMLElement>('.admin-lightbox-next')!
  prevBtn.style.display = state.images.length > 1 ? '' : 'none'
  nextBtn.style.display = state.images.length > 1 ? '' : 'none'
}

function close(): void {
  if (overlay) { overlay.remove(); overlay = null }
  document.body.style.overflow = ''
  document.removeEventListener('keydown', onKey)
  state = null
}

function fmtSize(b: number): string {
  if (b === 0) return '0 B'
  const k = 1024, s = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(b) / Math.log(k))
  return parseFloat((b / Math.pow(k, i)).toFixed(1)) + ' ' + s[i]
}

function escHtml(s: string): string {
  const d = document.createElement('div')
  d.textContent = s
  return d.innerHTML
}

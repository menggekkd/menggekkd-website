import { getLang } from '../../../data/i18n.ts'

import keyArrowLeft from '../../../assets/icons/key/Keyboard_Arrow_Left.webp'
import keyArrowRight from '../../../assets/icons/key/Keyboard_Arrow_Right.webp'
import keyEsc from '../../../assets/icons/key/Keyboard_Esc.webp'
import keyMouseLeft from '../../../assets/icons/key/Mouse_Key_1_Left.webp'

export interface LightboxElements {
  overlay: HTMLElement
  imgWrap: HTMLElement
  img: HTMLImageElement
  prevBtn: HTMLButtonElement
  nextBtn: HTMLButtonElement
  closeBtn: HTMLButtonElement
  details: HTMLElement
  titleEl: HTMLElement
  descEl: HTMLElement
  dateEl: HTMLElement
  counter: HTMLElement
  extLinksContainer: HTMLElement
  hintNav: HTMLElement
  hintClose: HTMLElement
  hintZoom: HTMLElement
}

export function buildOverlay(): HTMLElement {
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

export function getLightboxElements(overlay: HTMLElement): LightboxElements {
  return {
    overlay,
    imgWrap: overlay.querySelector('.lightbox-img-wrap')!,
    img: overlay.querySelector('.lightbox-img')!,
    prevBtn: overlay.querySelector('.lightbox-prev')!,
    nextBtn: overlay.querySelector('.lightbox-next')!,
    closeBtn: overlay.querySelector('.lightbox-close')!,
    details: overlay.querySelector('.lightbox-details')!,
    titleEl: overlay.querySelector('.lightbox-title')!,
    descEl: overlay.querySelector('.lightbox-desc')!,
    dateEl: overlay.querySelector('.lightbox-date')!,
    counter: overlay.querySelector('.lightbox-counter')!,
    extLinksContainer: overlay.querySelector('.lightbox-ext-links')!,
    hintNav: overlay.querySelector('.lightbox-hint-nav')!,
    hintClose: overlay.querySelector('.lightbox-hint-close')!,
    hintZoom: overlay.querySelector('.lightbox-hint-zoom')!,
  }
}

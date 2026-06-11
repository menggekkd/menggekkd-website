import type { Artwork } from '../../../data/artworks.ts'
import { getLocalized, getLang } from '../../../data/i18n.ts'
import { getPlatformIcon } from '../../../utils/platform.ts'
import type { LightboxElements } from './dom.ts'

export function renderKeyboardHints(elements: LightboxElements): void {
  const lang = getLang()
  elements.hintNav.textContent = lang === 'zh' ? '切换图片' : 'Navigate'
  elements.hintClose.textContent = lang === 'zh' ? '关闭灯箱' : 'Close'
  elements.hintZoom.textContent = lang === 'zh' ? '缩放图片' : 'Zoom'
}

export function renderArtworkMetadata(elements: LightboxElements, artwork: Artwork): void {
  const lang = getLang()
  elements.titleEl.textContent = getLocalized(artwork.title)
  elements.descEl.textContent = getLocalized(artwork.description)
  elements.img.alt = getLocalized(artwork.title)
  elements.dateEl.textContent = new Date(artwork.date).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  })
}

export function renderExternalLinks(elements: LightboxElements, artwork: Artwork): void {
  elements.extLinksContainer.innerHTML = ''
  if (artwork.externalUrl) {
    const urls = Array.isArray(artwork.externalUrl) ? artwork.externalUrl : [artwork.externalUrl]
    urls.forEach(url => {
      const a = document.createElement('a')
      a.className = 'lightbox-ext-link'
      a.href = url
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      a.setAttribute('aria-label', 'Open external link')
      a.innerHTML = `<i class="${getPlatformIcon(url)}" aria-hidden="true"></i>`
      elements.extLinksContainer.appendChild(a)
    })
    elements.extLinksContainer.style.display = ''
  } else {
    elements.extLinksContainer.style.display = 'none'
  }
}

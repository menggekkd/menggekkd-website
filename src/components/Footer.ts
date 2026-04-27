/**
 * Footer Component — Bottom bar
 * ─────────────────────────────────────────────────────────────────────────────
 * Reads all text from i18n.ts.
 *
 * Public API:
 *   mountFooter()  — create & mount
 *   hideFooter()   — hide for special pages
 *   showFooter()   — restore
 */

import { i18n, currentLang } from '../data/i18n.ts'
import { toggleNavigation } from './Navigation.ts'

class SiteFooter {
  private el: HTMLElement

  constructor() {
    this.el = this.build()
    document.body.appendChild(this.el)
  }

  private build(): HTMLElement {
    const dict = i18n[currentLang]

    const footer = document.createElement('footer')
    footer.id = 'site-footer'
    footer.className = 'site-footer'

    const inner = document.createElement('div')
    inner.className = 'footer-inner'

    // ── Left: nav toggle + social icons ─────────────────────────────────
    const left = document.createElement('div')
    left.className = 'footer-left'

    const navToggle = document.createElement('button')
    navToggle.className = 'footer-nav-toggle'
    navToggle.setAttribute('aria-label', dict.footer.openNav)
    navToggle.innerHTML = '<i class="fa-solid fa-bars"></i>'
    navToggle.addEventListener('click', toggleNavigation)
    left.appendChild(navToggle)

    dict.social.forEach(s => {
      const a = document.createElement('a')
      a.href = s.href
      a.className = 'footer-social-link'
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      a.setAttribute('aria-label', s.label)
      a.innerHTML = `<i class="${s.icon}"></i>`
      left.appendChild(a)
    })

    // ── Center: copyright ────────────────────────────────────────────────
    const center = document.createElement('div')
    center.className = 'footer-center'
    const copy = document.createElement('span')
    copy.className = 'footer-copyright'
    copy.textContent = dict.footer.copyright
    center.appendChild(copy)

    // ── Right: quick text links ──────────────────────────────────────────
    const right = document.createElement('div')
    right.className = 'footer-right'

    dict.footer.quickLinks.forEach(link => {
      const a = document.createElement('a')
      a.href = link.href
      a.className = 'footer-link'
      a.textContent = link.label
      right.appendChild(a)
    })

    inner.append(left, center, right)
    footer.appendChild(inner)
    return footer
  }

  show(): void { this.el.style.display = '' }
  hide(): void { this.el.style.display = 'none' }
}

// ── Singleton ────────────────────────────────────────────────────────────────
let _instance: SiteFooter | null = null
const getInstance = (): SiteFooter => {
  if (!_instance) _instance = new SiteFooter()
  return _instance
}

export const mountFooter  = (): void => { getInstance() }
export const hideFooter   = (): void => { getInstance().hide() }
export const showFooter   = (): void => { getInstance().show() }

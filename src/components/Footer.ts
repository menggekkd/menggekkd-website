/**
 * Footer Component — Bottom bar
 * ─────────────────────────────────────────────────────────────────────────────
 * Layout (3 rows):
 *   Row 1: [nav toggle]  ←left      right→  [social icons]
 *   Row 2:              [copyright — centered]
 *   Row 3: [quick links — left-aligned]
 *
 * Reads all text from i18n.ts.
 *
 * Public API:
 *   mountFooter()  — create & mount
 *   hideFooter()   — hide for special pages
 *   showFooter()   — restore
 */

import { i18n, setLang, getLang } from '../data/i18n.ts'
import { getPlatformIcon } from '../utils/platform.ts'
import { toggleNavigation } from './Navigation.ts'

class SiteFooter {
  private el: HTMLElement

  constructor() {
    this.el = this.build()
    document.body.appendChild(this.el)
    this.setupLanguageListener()
  }

  private build(): HTMLElement {
    const dict = i18n[getLang()]

    const footer = document.createElement('footer')
    footer.id = 'site-footer'
    footer.className = 'site-footer'

    const inner = document.createElement('div')
    inner.className = 'footer-inner'

    // ── Row 1: nav toggle (left) + social icons (right) ──────────────────
    const row1 = document.createElement('div')
    row1.className = 'footer-row footer-row--top'

    const navToggle = document.createElement('button')
    navToggle.className = 'footer-nav-toggle'
    navToggle.setAttribute('aria-label', dict.footer.openNav)
    navToggle.innerHTML = '<i class="fa-solid fa-bars"></i>'
    navToggle.addEventListener('click', toggleNavigation)

    const socials = document.createElement('div')
    socials.className = 'footer-socials'

    dict.social.forEach(s => {
      const a = document.createElement('a')
      a.href = s.href
      a.className = 'footer-social-link'
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      a.setAttribute('aria-label', s.label)
      a.innerHTML = `<i class="${getPlatformIcon(s.href)}"></i>`
      socials.appendChild(a)
    })

    row1.append(navToggle, socials)

    // ── Row 2: copyright (centered) ───────────────────────────────────────
    const row2 = document.createElement('div')
    row2.className = 'footer-row footer-row--copy'

    const copyMain = document.createElement('div')
    copyMain.className = 'footer-copy-main'

    const copyName = document.createElement('a')
    copyName.href = dict.footer.copyrightHref
    copyName.className = 'footer-copy-link'
    copyName.textContent = dict.footer.copyrightName

    const sep = document.createElement('span')
    sep.className = 'footer-copy-sep'
    sep.textContent = dict.footer.separator

    const poweredBy = document.createElement('a')
    poweredBy.href = dict.footer.poweredByHref
    poweredBy.className = 'footer-copy-link'
    poweredBy.target = '_blank'
    poweredBy.rel = 'noopener noreferrer'
    poweredBy.textContent = dict.footer.poweredBy

    copyMain.append(copyName, sep, poweredBy)

    const easterEgg = document.createElement('div')
    easterEgg.className = 'footer-easter-egg'
    easterEgg.textContent = dict.footer.easterEgg

    row2.append(copyMain, easterEgg)

    // ── Row 3: language toggle (left-aligned) ────────────────────────────
    const row3 = document.createElement('div')
    row3.className = 'footer-row footer-row--lang'

    

    const langButtons = document.createElement('div')
    langButtons.className = 'footer-lang-buttons'

    const enBtn = document.createElement('button')
    enBtn.className = `footer-lang-btn ${getLang() === 'en' ? 'active' : ''}`
    enBtn.textContent = 'EN'
    enBtn.setAttribute('aria-label', 'English')
    enBtn.addEventListener('click', () => {
      setLang('en')
    })

    const zhBtn = document.createElement('button')
    zhBtn.className = `footer-lang-btn ${getLang() === 'zh' ? 'active' : ''}`
    zhBtn.textContent = '中'
    zhBtn.setAttribute('aria-label', '中文')
    zhBtn.addEventListener('click', () => {
      setLang('zh')
    })

    langButtons.append(enBtn, zhBtn)
    row3.append(langButtons)

    // ── Row 4: quick links (left-aligned) ────────────────────────────────
    const row4 = document.createElement('div')
    row4.className = 'footer-row footer-row--links'

    dict.footer.quickLinks.forEach(link => {
      const a = document.createElement('a')
      a.href = link.href
      a.className = 'footer-link'
      a.textContent = link.label
      row4.appendChild(a)
    })

    inner.append(row1, row2, row3, row4)
    footer.appendChild(inner)
    return footer
  }

  private setupLanguageListener(): void {
    window.addEventListener('language-changed', () => {
      this.refresh()
    })
  }

  private refresh(): void {
    if (this.el.parentNode) {
      const newEl = this.build()
      this.el.parentNode.replaceChild(newEl, this.el)
      this.el = newEl
    }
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

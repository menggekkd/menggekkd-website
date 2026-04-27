/**
 * Header Component — Fixed top navigation bar
 * ─────────────────────────────────────────────────────────────────────────────
 * Reads labels from i18n.ts, nav links from navigation.ts.
 * Responsive: nav links collapse to a hamburger at ≤1024px.
 *
 * Public API:
 *   mountHeader()  — create & mount (call once from main.ts)
 *   hideHeader()   — hide for special pages (e.g. 404)
 *   showHeader()   — restore visibility
 */

import { navItems } from '../data/navigation.ts'
import { i18n, currentLang } from '../data/i18n.ts'
import { toggleNavigation } from './Navigation.ts'

class SiteHeader {
  private el: HTMLElement

  constructor() {
    this.el = this.build()
    document.body.insertAdjacentElement('afterbegin', this.el)
  }

  private build(): HTMLElement {
    const dict = i18n[currentLang]

    const header = document.createElement('header')
    header.id = 'site-header'
    header.className = 'site-header'

    const inner = document.createElement('div')
    inner.className = 'header-inner'

    // ── Avatar / Logo ────────────────────────────────────────────────────
    const avatarLink = document.createElement('a')
    avatarLink.href = '/'
    avatarLink.className = 'header-avatar'
    avatarLink.setAttribute('aria-label', 'Home')

    const avatarImg = document.createElement('img')
    avatarImg.src = '/assets/avatar.png'
    avatarImg.alt = 'MenggeKKD'
    avatarImg.className = 'header-avatar-img'
    avatarImg.onerror = () => {
      avatarLink.innerHTML = '<i class="fa-solid fa-user-astronaut"></i>'
      avatarLink.classList.add('header-avatar--icon')
    }
    avatarLink.appendChild(avatarImg)

    // ── Desktop nav links ────────────────────────────────────────────────
    const nav = document.createElement('nav')
    nav.className = 'header-nav'
    nav.setAttribute('aria-label', 'Main navigation')

    navItems.forEach(item => {
      const a = document.createElement('a')
      a.href = item.href ?? '#'
      a.className = 'header-nav-link'
      a.textContent = item.label[currentLang]
      nav.appendChild(a)
    })

    // ── Mobile hamburger toggle ──────────────────────────────────────────
    const navToggle = document.createElement('button')
    navToggle.id = 'header-nav-toggle'
    navToggle.className = 'header-nav-toggle'
    navToggle.setAttribute('aria-label', dict.header.openNav)
    navToggle.innerHTML = '<i class="fa-solid fa-bars"></i>'
    navToggle.addEventListener('click', toggleNavigation)

    // ── Right group: social icons + support button ───────────────────────
    const right = document.createElement('div')
    right.className = 'header-right'

    dict.social.forEach(s => {
      const a = document.createElement('a')
      a.href = s.href
      a.className = 'header-social-link'
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      a.setAttribute('aria-label', s.label)
      a.innerHTML = `<i class="${s.icon}"></i>`
      right.appendChild(a)
    })

    const supportBtn = document.createElement('a')
    supportBtn.href = dict.header.supportHref
    supportBtn.className = 'header-support-btn'
    supportBtn.target = '_blank'
    supportBtn.rel = 'noopener noreferrer'
    supportBtn.textContent = dict.header.support
    right.appendChild(supportBtn)

    inner.append(avatarLink, nav, navToggle, right)
    header.appendChild(inner)
    return header
  }

  // ── Public API ───────────────────────────────────────────────────────────
  show(): void { this.el.style.display = '' }
  hide(): void { this.el.style.display = 'none' }
}

// ── Singleton ────────────────────────────────────────────────────────────────
let _instance: SiteHeader | null = null
const getInstance = (): SiteHeader => {
  if (!_instance) _instance = new SiteHeader()
  return _instance
}

export const mountHeader  = (): void => { getInstance() }
export const hideHeader   = (): void => { getInstance().hide() }
export const showHeader   = (): void => { getInstance().show() }

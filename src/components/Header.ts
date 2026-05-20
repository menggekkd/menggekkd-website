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
import { i18n, getLang } from '../data/i18n.ts'
import { getPlatformIcon } from '../utils/platform.ts'
import { toggleNavigation } from './Navigation.ts'
import { mountBackToTop } from './BackToTop.ts'
import avatarSrc from '../assets/icons/profile/PFP_MengGeKKD.webp'

class SiteHeader {
  private el: HTMLElement

  constructor() {
    this.el = this.build()
    document.body.insertAdjacentElement('afterbegin', this.el)
    this.setupLanguageListener()
  }

  private build(): HTMLElement {
    const dict = i18n[getLang()]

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
    avatarImg.src = avatarSrc
    avatarImg.alt = 'MenggeKKD'
    avatarImg.className = 'header-avatar-img'
    avatarImg.onerror = () => {
      avatarLink.innerHTML = '<i class="fa-solid fa-user-astronaut"></i>'
      avatarLink.classList.add('header-avatar--icon')
    }
    avatarLink.appendChild(avatarImg)

    // ── Desktop nav links (with hover dropdown for items with children) ──
    const nav = document.createElement('nav')
    nav.className = 'header-nav'
    nav.setAttribute('aria-label', 'Main navigation')

    navItems.forEach(item => {
      const hasChildren = !!item.children?.length

      // Wrapper — position:relative anchor for dropdown
      const wrapper = document.createElement('div')
      wrapper.className = 'header-nav-item' +
        (hasChildren ? ' header-nav-item--has-dropdown' : '')

      // Parent link
      const link = document.createElement('a')
      link.href = item.href ?? '#'
      link.className = 'header-nav-link'

      const labelSpan = document.createElement('span')
      labelSpan.textContent = item.label[getLang()]
      link.appendChild(labelSpan)

      if (hasChildren) {
        // Chevron icon next to label
        const chevron = document.createElement('i')
        chevron.className = 'fa-solid fa-chevron-down header-nav-chevron'
        link.appendChild(chevron)

        // Dropdown panel
        const dropdown = document.createElement('div')
        dropdown.className = 'header-dropdown'
        // Invisible bridge: prevents hover gap between link and dropdown
        dropdown.setAttribute('aria-hidden', 'true')

        item.children!.forEach(child => {
          const childLink = document.createElement('a')
          childLink.href = child.href ?? '#'
          childLink.className = 'header-dropdown-item'
          childLink.textContent = child.label[getLang()]
          dropdown.appendChild(childLink)
        })

        wrapper.append(link, dropdown)
      } else {
        wrapper.appendChild(link)
      }

      nav.appendChild(wrapper)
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
      a.innerHTML = `<i class="${getPlatformIcon(s.href)}"></i>`
      right.appendChild(a)
    })

    const supportBtn = document.createElement('a')
    const lang = getLang()
    supportBtn.href = dict.header.supportHref
    supportBtn.className = 'header-support-btn'
    supportBtn.target = '_blank'
    supportBtn.rel = 'noopener noreferrer'
    supportBtn.setAttribute('aria-label', dict.header.support)
    supportBtn.innerHTML = lang === 'zh' ? 
      '<i class="fa-solid fa-bolt-lightning" aria-hidden="true">' + '</i><span>' + dict.header.support + '</span>' : 
      '<i class="fa-solid fa-heart" aria-hidden="true">' + '</i><span>' + dict.header.support + '</span>'
    right.appendChild(supportBtn)

    inner.append(avatarLink, nav, navToggle, right)
    header.appendChild(inner)
    return header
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

export const mountHeader  = (): void => { 
  getInstance() 
  mountBackToTop()
}
export const hideHeader   = (): void => { getInstance().hide() }
export const showHeader   = (): void => { getInstance().show() }

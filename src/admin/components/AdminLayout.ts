/**
 * AdminLayout — Dashboard shell with sidebar navigation
 */

import { logout } from '../utils/api.ts'

export interface NavSection {
  heading?: string
  items: NavItem[]
}

export interface NavItem {
  id: string
  label: string
  icon: string
  onClick: () => void
}

export class AdminLayout {
  private sidebarEl!: HTMLElement
  private contentEl!: HTMLElement
  private topbarTitleEl!: HTMLElement
  private navItems: Map<string, HTMLElement> = new Map()
  private root: HTMLElement
  private sections: NavSection[]
  private onLogout: () => void

  constructor(
    root: HTMLElement,
    sections: NavSection[],
    onLogout: () => void,
  ) {
    this.root = root
    this.sections = sections
    this.onLogout = onLogout
    this.build()
  }

  private build(): void {
    this.root.innerHTML = ''

    const layout = document.createElement('div')
    layout.className = 'admin-layout'

    // ── Sidebar ────────────────────────────────────────────────────────
    this.sidebarEl = document.createElement('aside')
    this.sidebarEl.className = 'admin-sidebar'

    // Brand
    const brand = document.createElement('div')
    brand.className = 'admin-sidebar-brand'
    brand.innerHTML = '<i class="fa-solid fa-shield-halved"></i><span>Admin Panel</span>'
    this.sidebarEl.appendChild(brand)

    // Nav
    const nav = document.createElement('nav')
    nav.className = 'admin-sidebar-nav'

    this.sections.forEach(section => {
      if (section.heading) {
        const heading = document.createElement('div')
        heading.className = 'admin-nav-section'
        heading.textContent = section.heading
        nav.appendChild(heading)
      }

      section.items.forEach(item => {
        const btn = document.createElement('button')
        btn.className = 'admin-nav-item'
        btn.innerHTML = `<i class="${item.icon}"></i><span>${item.label}</span>`
        btn.addEventListener('click', () => {
          this.setActive(item.id)
          item.onClick()
        })
        nav.appendChild(btn)
        this.navItems.set(item.id, btn)
      })
    })

    this.sidebarEl.appendChild(nav)

    // Footer
    const footer = document.createElement('div')
    footer.className = 'admin-sidebar-footer'
    footer.innerHTML = `
      <button onclick="window.open('/','_blank')"><i class="fa-solid fa-arrow-up-right-from-square"></i> View Site</button>
    `
    const logoutBtn = document.createElement('button')
    logoutBtn.className = 'logout-btn'
    logoutBtn.innerHTML = '<i class="fa-solid fa-right-from-bracket"></i> Sign Out'
    logoutBtn.addEventListener('click', () => {
      logout()
      this.onLogout()
    })
    footer.appendChild(logoutBtn)
    this.sidebarEl.appendChild(footer)

    // ── Main ────────────────────────────────────────────────────────────
    const main = document.createElement('main')
    main.className = 'admin-main'

    const topbar = document.createElement('div')
    topbar.className = 'admin-topbar'
    this.topbarTitleEl = document.createElement('h2')
    topbar.appendChild(this.topbarTitleEl)

    const topbarActions = document.createElement('div')
    topbarActions.className = 'admin-topbar-actions'
    topbar.appendChild(topbarActions)

    const contentArea = document.createElement('div')
    contentArea.className = 'admin-content'
    this.contentEl = contentArea

    main.append(topbar, contentArea)
    layout.append(this.sidebarEl, main)
    this.root.appendChild(layout)
  }

  setActive(id: string): void {
    this.navItems.forEach(el => el.classList.remove('active'))
    const item = this.navItems.get(id)
    item?.classList.add('active')
  }

  setTitle(title: string): void {
    this.topbarTitleEl.textContent = title
  }

  getContentArea(): HTMLElement {
    return this.contentEl
  }
}

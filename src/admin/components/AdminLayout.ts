/**
 * AdminLayout — Dashboard shell with collapsible Notion-style sidebar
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

type SidebarState = 'expanded' | 'collapsed' | 'hidden'

export class AdminLayout {
  private sidebarEl!: HTMLElement
  private contentEl!: HTMLElement
  private topbarTitleEl!: HTMLElement
  private mainEl!: HTMLElement
  private navItems: Map<string, HTMLElement> = new Map()
  private navCallbacks: Map<string, () => void> = new Map()
  private root: HTMLElement
  private sections: NavSection[]
  private onLogout: () => void
  private sidebarState: SidebarState = 'expanded'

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
    brand.innerHTML = '<i class="fa-solid fa-user-gear"></i><span>Admin Panel</span>'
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
          // On mobile, close sidebar after navigation
          if (window.innerWidth < 768) this.setSidebarState('hidden')
        })
        nav.appendChild(btn)
        this.navItems.set(item.id, btn)
        this.navCallbacks.set(item.id, item.onClick)
      })
    })

    this.sidebarEl.appendChild(nav)

    // Mobile close button (hidden on desktop, shown on mobile)
    const mobileClose = document.createElement('button')
    mobileClose.className = 'admin-sidebar-mobile-close'
    mobileClose.innerHTML = '<i class="fa-solid fa-xmark"></i>'
    mobileClose.addEventListener('click', () => this.closeMobileSidebar())
    this.sidebarEl.appendChild(mobileClose)

    // Collapse toggle (between nav and footer)
    const collapseBtn = document.createElement('button')
    collapseBtn.className = 'admin-sidebar-collapse'
    collapseBtn.innerHTML = '<i class="fa-solid fa-angles-left"></i><span class="admin-sidebar-collapse-label">Collapse</span>'
    collapseBtn.addEventListener('click', () => this.toggleCollapse())
    this.sidebarEl.appendChild(collapseBtn)

    // Footer
    const footer = document.createElement('div')
    footer.className = 'admin-sidebar-footer'
    footer.innerHTML = `
      <button onclick="window.open('/','_blank')"><i class="fa-solid fa-arrow-up-right-from-square"></i><span> View Site</span></button>
    `
    const logoutBtn = document.createElement('button')
    logoutBtn.className = 'logout-btn'
    logoutBtn.innerHTML = '<i class="fa-solid fa-right-from-bracket"></i><span> Sign Out</span>'
    logoutBtn.addEventListener('click', () => {
      logout()
      this.onLogout()
    })
    footer.appendChild(logoutBtn)
    this.sidebarEl.appendChild(footer)

    // ── Main ────────────────────────────────────────────────────────────
    this.mainEl = document.createElement('main')
    this.mainEl.className = 'admin-main'

    const topbar = document.createElement('div')
    topbar.className = 'admin-topbar'

    // Mobile hamburger toggle (hidden on desktop via CSS)
    const mobileToggle = document.createElement('button')
    mobileToggle.className = 'admin-topbar-mobile-toggle'
    mobileToggle.innerHTML = '<i class="fa-solid fa-bars"></i>'
    mobileToggle.setAttribute('aria-label', 'Menu')
    mobileToggle.addEventListener('click', () => this.toggleMobileSidebar())
    topbar.appendChild(mobileToggle)

    this.topbarTitleEl = document.createElement('h2')
    topbar.appendChild(this.topbarTitleEl)

    const spacer = document.createElement('div')
    spacer.className = 'admin-topbar-spacer'
    topbar.appendChild(spacer)

    const topbarActions = document.createElement('div')
    topbarActions.className = 'admin-topbar-actions'
    topbar.appendChild(topbarActions)

    const contentArea = document.createElement('div')
    contentArea.className = 'admin-content'
    this.contentEl = contentArea

    this.mainEl.append(topbar, contentArea)

    // Close mobile sidebar when clicking main content
    this.mainEl.addEventListener('click', (e) => {
      if (window.innerWidth < 768 && this.sidebarEl.classList.contains('admin-sidebar--mobile-open')) {
        const target = e.target as HTMLElement
        if (!target.closest('.admin-sidebar') && !target.closest('.admin-topbar-mobile-toggle')) {
          this.closeMobileSidebar()
        }
      }
    })

    layout.append(this.sidebarEl, this.mainEl)
    this.root.appendChild(layout)
  }

  /** Toggle between expanded and collapsed */
  private toggleCollapse(): void {
    const next: SidebarState = this.sidebarState === 'collapsed' ? 'expanded' : 'collapsed'
    this.setSidebarState(next)
  }

  /** Toggle mobile sidebar overlay */
  private toggleMobileSidebar(): void {
    const isOpen = this.sidebarEl.classList.contains('admin-sidebar--mobile-open')
    if (isOpen) {
      this.closeMobileSidebar()
    } else {
      this.sidebarEl.classList.remove('admin-sidebar--collapsed')
      this.sidebarEl.classList.add('admin-sidebar--mobile-open')
    }
  }

  /** Close mobile sidebar */
  private closeMobileSidebar(): void {
    this.sidebarEl.classList.remove('admin-sidebar--mobile-open')
  }

  setSidebarState(state: SidebarState): void {
    this.sidebarState = state

    this.sidebarEl.classList.remove('admin-sidebar--collapsed', 'admin-sidebar--mobile-open')
    this.mainEl.classList.remove('admin-main--full', 'admin-main--collapsed')

    if (state === 'collapsed') {
      this.sidebarEl.classList.add('admin-sidebar--collapsed')
      this.mainEl.classList.add('admin-main--collapsed')
    } else if (state === 'hidden') {
      this.mainEl.classList.add('admin-main--full')
      // On mobile, sidebar slides out
      if (window.innerWidth < 768) {
        this.sidebarEl.classList.remove('admin-sidebar--mobile-open')
        this.sidebarEl.classList.add('admin-sidebar--collapsed')
      }
    } else {
      // expanded — on mobile, show sidebar as overlay
      if (window.innerWidth < 768) {
        this.sidebarEl.classList.add('admin-sidebar--mobile-open')
        this.mainEl.classList.add('admin-main--full')
      }
    }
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

  /** Programmatically trigger a navigation item by id */
  navigateTo(id: string): void {
    const callback = this.navCallbacks.get(id)
    if (callback) {
      this.setActive(id)
      callback()
    }
  }
}

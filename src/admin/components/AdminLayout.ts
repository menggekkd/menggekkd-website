import { createElement, createRef, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { AdminLayoutIsland, type AdminLayoutIslandHandle } from '../react/AdminLayoutIsland.tsx'
import { mountReactIsland, unmountReactIsland } from '../react/mountReactIsland.tsx'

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
  private handleRef: RefObject<AdminLayoutIslandHandle | null> = createRef<AdminLayoutIslandHandle>()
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
    flushSync(() => {
      mountReactIsland(
        this.root,
        createElement(AdminLayoutIsland, {
          ref: this.handleRef,
          sections: this.sections,
          onLogout: this.onLogout,
        }),
      )
    })
  }

  setSidebarState(state: SidebarState): void {
    flushSync(() => {
      this.handleRef.current?.setSidebarState(state)
    })
  }

  setActive(id: string): void {
    flushSync(() => {
      this.handleRef.current?.setActive(id)
    })
  }

  setTitle(title: string): void {
    flushSync(() => {
      this.handleRef.current?.setTitle(title)
    })
  }

  getContentArea(): HTMLElement {
    const content = this.handleRef.current?.getContentArea()
    if (!content) throw new Error('AdminLayout content area is not mounted')
    return content
  }

  showLoading(): HTMLElement {
    const content = this.getContentArea()
    unmountReactIsland(content)
    content.innerHTML = '<div class="admin-loading-overlay"><span class="admin-spinner"></span></div>'
    return content
  }

  navigateTo(id: string): void {
    this.handleRef.current?.navigateTo(id)
  }
}

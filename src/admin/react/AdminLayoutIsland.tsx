import { forwardRef, useImperativeHandle, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { logout } from '../utils/api.ts'
import type { AdminNavSection } from '../data/admin-routes.ts'

type SidebarState = 'expanded' | 'collapsed' | 'hidden'

export interface AdminLayoutIslandHandle {
  getContentArea: () => HTMLElement | null
  navigateTo: (id: string) => void
  setActive: (id: string) => void
  setSidebarState: (state: SidebarState) => void
  setTitle: (title: string) => void
}

export type AdminLayoutNavigateHandler = (id: string) => void

export interface AdminLayoutIslandProps {
  sections: AdminNavSection[]
  onLogout: () => void
  activeId?: string
  title?: string
  sidebarState?: SidebarState
  onNavigate?: AdminLayoutNavigateHandler
  children?: ReactNode
}

export const AdminLayoutIsland = forwardRef<AdminLayoutIslandHandle, AdminLayoutIslandProps>(function AdminLayoutIsland(
  {
    sections,
    onLogout,
    activeId: controlledActiveId,
    title: controlledTitle,
    sidebarState: controlledSidebarState,
    onNavigate,
    children,
  },
  ref,
): ReactElement {
  const [internalTitle, setInternalTitle] = useState('')
  const [internalActiveId, setInternalActiveId] = useState('')
  const [internalSidebarState, setInternalSidebarState] = useState<SidebarState>('expanded')
  const [mobileOpen, setMobileOpen] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)
  const navRefs = useRef(new Map<string, HTMLButtonElement>())
  const title = controlledTitle ?? internalTitle
  const activeId = controlledActiveId ?? internalActiveId
  const sidebarState = controlledSidebarState ?? internalSidebarState

  function closeMobileSidebar(): void {
    setMobileOpen(false)
  }

  function toggleMobileSidebar(): void {
    setInternalSidebarState('expanded')
    setMobileOpen(value => !value)
  }

  function selectNavItem(id: string): void {
    const item = sections.flatMap(section => section.items).find(navItem => navItem.id === id)
    if (!item) return
    setInternalActiveId(id)
    item.onClick()
    onNavigate?.(id)
    if (window.innerWidth < 768) setInternalSidebarState('hidden')
  }

  useImperativeHandle(ref, () => ({
    getContentArea: () => contentRef.current,
    navigateTo: id => {
      const button = navRefs.current.get(id)
      if (button) button.click()
    },
    setActive: setInternalActiveId,
    setSidebarState: setInternalSidebarState,
    setTitle: setInternalTitle,
  }), [sections, onNavigate])

  const sidebarClasses = [
    'admin-sidebar',
    sidebarState === 'collapsed' ? 'admin-sidebar--collapsed' : '',
    sidebarState === 'hidden' && window.innerWidth < 768 ? 'admin-sidebar--collapsed' : '',
    mobileOpen ? 'admin-sidebar--mobile-open' : '',
  ].filter(Boolean).join(' ')

  const mainClasses = [
    'admin-main',
    sidebarState === 'collapsed' ? 'admin-main--collapsed' : '',
    sidebarState === 'hidden' || (sidebarState === 'expanded' && window.innerWidth < 768) ? 'admin-main--full' : '',
  ].filter(Boolean).join(' ')

  return (
    <div data-react-island="admin-layout" className="admin-layout">
      <aside className={sidebarClasses}>
        <div className="admin-sidebar-brand">
          <i className="fa-solid fa-user-gear" />
          <span>Admin Panel</span>
        </div>
        <nav className="admin-sidebar-nav">
          {sections.map((section, sectionIndex) => (
            <div key={section.heading || sectionIndex}>
              {section.heading ? <div className="admin-nav-section">{section.heading}</div> : null}
              {section.items.map(item => (
                <button
                  className={`admin-nav-item${activeId === item.id ? ' active' : ''}`}
                  key={item.id}
                  type="button"
                  ref={element => {
                    if (element) navRefs.current.set(item.id, element)
                    else navRefs.current.delete(item.id)
                  }}
                  onClick={() => selectNavItem(item.id)}
                >
                  <i className={item.icon} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>
        <button className="admin-sidebar-mobile-close" type="button" onClick={closeMobileSidebar}>
          <i className="fa-solid fa-xmark" />
        </button>
        <button
          className="admin-sidebar-collapse"
          type="button"
          onClick={() => setInternalSidebarState(value => value === 'collapsed' ? 'expanded' : 'collapsed')}
        >
          <i className="fa-solid fa-angles-left" />
          <span className="admin-sidebar-collapse-label">Collapse</span>
        </button>
        <div className="admin-sidebar-footer">
          <button type="button" onClick={() => window.open('/', '_blank')}>
            <i className="fa-solid fa-arrow-up-right-from-square" />
            <span> View Site</span>
          </button>
          <button
            className="logout-btn"
            type="button"
            onClick={() => {
              logout()
              onLogout()
            }}
          >
            <i className="fa-solid fa-right-from-bracket" />
            <span> Sign Out</span>
          </button>
        </div>
      </aside>
      <main
        className={mainClasses}
        onClick={event => {
          if (window.innerWidth >= 768 || !mobileOpen) return
          const target = event.target as HTMLElement
          if (!target.closest('.admin-sidebar') && !target.closest('.admin-topbar-mobile-toggle')) closeMobileSidebar()
        }}
      >
        <div className="admin-topbar">
          <button className="admin-topbar-mobile-toggle" type="button" aria-label="Menu" onClick={toggleMobileSidebar}>
            <i className="fa-solid fa-bars" />
          </button>
          <h2>{title}</h2>
          <div className="admin-topbar-spacer" />
          <div className="admin-topbar-actions" />
        </div>
        <div className="admin-content" ref={contentRef}>{children}</div>
      </main>
    </div>
  )
})

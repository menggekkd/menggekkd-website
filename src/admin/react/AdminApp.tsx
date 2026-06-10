import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { initDataBridge } from '../data/bridge.ts'
import {
  createAdminNavSections,
  defaultAdminRouteId,
  getAdminRoute,
  type AdminRouteId,
} from '../data/admin-routes.ts'
import { initImageStore, isAuthenticated } from '../utils/api.ts'
import { makeColumnsResizable } from '../utils/TableResize.ts'
import { unmountReactIsland } from './mountReactIsland.tsx'
import { AdminAuthIsland } from './AdminAuthIsland.tsx'
import { AdminLayoutIsland, type AdminLayoutIslandHandle } from './AdminLayoutIsland.tsx'

export function AdminApp(): ReactElement {
  const layoutRef = useRef<AdminLayoutIslandHandle>(null)
  const [isReady, setIsReady] = useState(false)
  const [authenticated, setAuthenticated] = useState(false)
  const [activeId, setActiveId] = useState<AdminRouteId>(defaultAdminRouteId)
  const activeRoute = getAdminRoute(activeId) ?? getAdminRoute(defaultAdminRouteId)!

  const navigate = useCallback((navId: string): void => {
    const route = getAdminRoute(navId)
    if (!route) return
    setActiveId(route.id)
  }, [])

  const navSections = useMemo(() => createAdminNavSections(navigate), [navigate])

  useEffect(() => {
    let cancelled = false

    async function bootstrap(): Promise<void> {
      await Promise.all([initDataBridge(), initImageStore()])
      if (cancelled) return
      setAuthenticated(isAuthenticated())
      setIsReady(true)
    }

    void bootstrap()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    function expireAuth(): void {
      setAuthenticated(false)
      setActiveId(defaultAdminRouteId)
    }

    window.addEventListener('admin-auth-expired', expireAuth)
    return () => window.removeEventListener('admin-auth-expired', expireAuth)
  }, [])

  useEffect(() => {
    if (!isReady || !authenticated) return undefined

    const content = layoutRef.current?.getContentArea()
    if (!content) return undefined

    let cancelled = false

    const renderTimer = window.setTimeout(() => {
      unmountReactIsland(content)
      if (cancelled) return
      content.replaceChildren(createRouteLoadingElement())

      Promise.resolve(activeRoute.render(content, { onNavigate: navigate })).catch(error => {
        if (cancelled) return
        unmountReactIsland(content)
        content.replaceChildren(createRouteErrorElement(error))
      })
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(renderTimer)
      window.setTimeout(() => unmountReactIsland(content), 0)
    }
  }, [activeRoute, authenticated, isReady, navigate])

  useEffect(() => {
    if (!isReady || !authenticated) return undefined

    const content = layoutRef.current?.getContentArea()
    if (!content) return undefined

    const applyResizeHandles = (): void => {
      content.querySelectorAll('.admin-table').forEach(table => {
        if (table.hasAttribute('data-resizable')) return
        table.setAttribute('data-resizable', '')
        makeColumnsResizable(table as HTMLTableElement)
      })
    }

    applyResizeHandles()
    const observer = new MutationObserver(applyResizeHandles)
    observer.observe(content, { childList: true, subtree: true })

    return () => observer.disconnect()
  }, [activeId, authenticated, isReady])

  if (!isReady) {
    return <div className="admin-loading-overlay"><span className="admin-spinner" /></div>
  }

  if (!authenticated) {
    return (
      <AdminAuthIsland
        onLoginSuccess={() => {
          setAuthenticated(isAuthenticated())
          setActiveId(defaultAdminRouteId)
        }}
      />
    )
  }

  return (
    <AdminLayoutIsland
      ref={layoutRef}
      sections={navSections}
      onLogout={() => {
        setAuthenticated(false)
        setActiveId(defaultAdminRouteId)
      }}
      activeId={activeId}
      title={activeRoute.title}
    />
  )
}

function createRouteLoadingElement(): HTMLElement {
  const root = document.createElement('div')
  root.className = 'admin-loading-overlay'

  const spinner = document.createElement('span')
  spinner.className = 'admin-spinner'

  root.append(spinner)
  return root
}

function createRouteErrorElement(error: unknown): HTMLElement {
  const root = document.createElement('div')
  root.className = 'admin-empty-state'
  root.style.padding = '32px'

  const icon = document.createElement('i')
  icon.className = 'fa-solid fa-triangle-exclamation'

  const title = document.createElement('h3')
  title.textContent = 'Failed to load'

  const message = document.createElement('p')
  message.textContent = error instanceof Error ? error.message : 'Unknown error'

  root.append(icon, title, message)
  return root
}

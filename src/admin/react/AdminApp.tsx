import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type ReactElement,
  type ReactNode,
} from 'react'
import { initDataBridge } from '../data/bridge.ts'
import {
  createAdminNavSections,
  defaultAdminRouteId,
  getAdminRoute,
  type AdminRouteId,
} from '../data/admin-routes.ts'
import { initImageStore, isAuthenticated } from '../utils/api.ts'
import { makeColumnsResizable } from '../utils/TableResize.ts'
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

  const ActiveRouteComponent = activeRoute.Component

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
    >
      <AdminRouteErrorBoundary key={activeRoute.id}>
        <ActiveRouteComponent onNavigate={navigate} />
      </AdminRouteErrorBoundary>
    </AdminLayoutIsland>
  )
}

interface AdminRouteErrorBoundaryProps {
  children: ReactNode
}

interface AdminRouteErrorBoundaryState {
  error: unknown
}

class AdminRouteErrorBoundary extends Component<AdminRouteErrorBoundaryProps, AdminRouteErrorBoundaryState> {
  state: AdminRouteErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: unknown): AdminRouteErrorBoundaryState {
    return { error }
  }

  componentDidCatch(_error: unknown, _errorInfo: ErrorInfo): void {
    // React still logs component stack in development; UI keeps the error inert.
  }

  render(): ReactNode {
    if (this.state.error) return <RouteErrorState error={this.state.error} />
    return this.props.children
  }
}

function RouteErrorState({ error }: { error: unknown }): ReactElement {
  return (
    <div className="admin-empty-state" style={{ padding: 32 }}>
      <i className="fa-solid fa-triangle-exclamation" />
      <h3>Failed to load</h3>
      <p>{error instanceof Error ? error.message : 'Unknown error'}</p>
    </div>
  )
}

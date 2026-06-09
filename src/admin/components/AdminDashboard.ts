import { createElement } from 'react'
import { AdminDashboardIsland, fetchDashboardStats } from '../react/AdminDashboardIsland.tsx'
import type { AdminDashboardNavigateHandler } from '../react/AdminDashboardIsland.tsx'
import { mountReactIsland } from '../react/mountReactIsland.tsx'

interface RenderDashboardOptions {
  onNavigate?: AdminDashboardNavigateHandler
}

let defaultDashboardNavigate: AdminDashboardNavigateHandler | undefined

export function setDefaultDashboardNavigate(onNavigate: AdminDashboardNavigateHandler | undefined): void {
  defaultDashboardNavigate = onNavigate
}

export async function renderDashboard(container: HTMLElement, options: RenderDashboardOptions = {}): Promise<void> {
  const onNavigate = options.onNavigate || defaultDashboardNavigate

  mountReactIsland(container, createElement(AdminDashboardIsland, { stats: null, onNavigate }))
  const stats = await fetchDashboardStats()
  mountReactIsland(container, createElement(AdminDashboardIsland, { stats, onNavigate }))
}

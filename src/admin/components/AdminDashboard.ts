import { createElement } from 'react'
import { AdminDashboardIsland, fetchDashboardStats } from '../react/AdminDashboardIsland.tsx'
import type { AdminDashboardNavigateHandler } from '../react/AdminDashboardIsland.tsx'
import { mountReactIsland } from '../react/mountReactIsland.tsx'

interface RenderDashboardOptions {
  onNavigate?: AdminDashboardNavigateHandler
}

export async function renderDashboard(container: HTMLElement, options: RenderDashboardOptions = {}): Promise<void> {
  const onNavigate = options.onNavigate

  mountReactIsland(container, createElement(AdminDashboardIsland, { stats: null, onNavigate }))
  const stats = await fetchDashboardStats()
  mountReactIsland(container, createElement(AdminDashboardIsland, { stats, onNavigate }))
}

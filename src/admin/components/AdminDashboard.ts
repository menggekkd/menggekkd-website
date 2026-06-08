import { createElement } from 'react'
import { AdminDashboardIsland, fetchDashboardStats } from '../react/AdminDashboardIsland.tsx'
import { mountReactIsland } from '../react/mountReactIsland.tsx'

export async function renderDashboard(container: HTMLElement): Promise<void> {
  mountReactIsland(container, createElement(AdminDashboardIsland, { stats: null }))
  const stats = await fetchDashboardStats()
  mountReactIsland(container, createElement(AdminDashboardIsland, { stats }))
}

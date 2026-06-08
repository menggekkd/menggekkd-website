import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { AdminAuthIsland } from '../react/AdminAuthIsland.tsx'
import { mountReactIsland } from '../react/mountReactIsland.tsx'

export interface AuthCallbacks {
  onLoginSuccess: () => void
}

export function renderLoginPage(root: HTMLElement, callbacks: AuthCallbacks): void {
  flushSync(() => {
    mountReactIsland(root, createElement(AdminAuthIsland, callbacks))
  })
}

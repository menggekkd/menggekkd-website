import { createElement } from 'react'
import { backToTopConfig } from '../../data/back-to-top.ts'
import { mountReactRoot, type ReactRootCleanup } from '../../shared/react/mountReactRoot.tsx'
import { BackToTopIsland } from './BackToTopIsland.tsx'

export class BackToTop {
  private host: HTMLElement
  private cleanup: ReactRootCleanup

  constructor() {
    this.host = document.createElement('div')
    this.host.dataset.reactIsland = 'back-to-top'
    document.body.appendChild(this.host)
    this.cleanup = mountReactRoot(this.host, createElement(BackToTopIsland))
  }

  get mounted(): boolean {
    return this.host.isConnected
  }

  destroy(): void {
    this.cleanup()
    this.host.remove()
  }
}

let instance: BackToTop | null = null

function resetDetachedInstance(): void {
  if (!instance || instance.mounted) return

  instance.destroy()
  instance = null
}

function isBackToTopEnabled(pathname: string): boolean {
  const { enabledPaths } = backToTopConfig

  return enabledPaths.includes('*') || enabledPaths.some(path => {
    if (path === '/' && (pathname === '/' || pathname === '/index.html')) {
      return true
    }

    return pathname === path
  })
}

/**
 * Checks the configuration and mounts the Back to Top button if the current page is enabled.
 * Designed to be called safely on every page load.
 */
export function mountBackToTop(): void {
  resetDetachedInstance()

  if (instance) return
  if (!isBackToTopEnabled(window.location.pathname)) return

  instance = new BackToTop()
}

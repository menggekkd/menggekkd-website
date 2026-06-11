import { createElement } from 'react'
import { mountReactRoot, type ReactRootCleanup } from '../../shared/react/mountReactRoot.tsx'
import { NavigationIsland } from './NavigationIsland.tsx'

class NavigationOverlay {
  private overlay: HTMLElement
  private isOpen = false
  private cleanup: ReactRootCleanup
  private removeClosingClass: (() => void) | null = null

  constructor() {
    this.overlay = this.createOverlayHost()
    document.body.appendChild(this.overlay)
    this.cleanup = mountReactRoot(this.overlay, createElement(NavigationIsland, {
      onClose: () => this.close(),
    }))
    document.addEventListener('keydown', this.handleKeyDown)
  }

  get mounted(): boolean {
    return this.overlay.isConnected
  }

  open(): void {
    this.removeClosingClass?.()
    this.overlay.classList.remove('nav-overlay--closing')
    this.overlay.classList.add('nav-overlay--visible')
    this.overlay.setAttribute('aria-hidden', 'false')
    this.isOpen = true
    document.body.style.overflow = 'hidden'
  }

  close(): void {
    this.isOpen = false
    this.overlay.classList.add('nav-overlay--closing')
    this.overlay.classList.remove('nav-overlay--visible')
    this.overlay.setAttribute('aria-hidden', 'true')
    document.body.style.overflow = ''

    const handleTransitionEnd = () => {
      this.overlay.classList.remove('nav-overlay--closing')
      this.removeClosingClass = null
    }

    this.removeClosingClass?.()
    this.removeClosingClass = () => {
      this.overlay.removeEventListener('transitionend', handleTransitionEnd)
      this.removeClosingClass = null
    }
    this.overlay.addEventListener('transitionend', handleTransitionEnd, { once: true })
  }

  toggle(): void {
    if (this.isOpen) {
      this.close()
      return
    }

    this.open()
  }

  destroy(): void {
    this.removeClosingClass?.()
    document.removeEventListener('keydown', this.handleKeyDown)
    this.cleanup()
    this.overlay.remove()

    if (this.isOpen) {
      document.body.style.overflow = ''
    }
  }

  private createOverlayHost(): HTMLElement {
    const overlay = document.createElement('div')
    overlay.id = 'nav-overlay'
    overlay.className = 'nav-overlay'
    overlay.setAttribute('role', 'dialog')
    overlay.setAttribute('aria-modal', 'true')
    overlay.setAttribute('aria-label', 'Navigation menu')
    overlay.setAttribute('aria-hidden', 'true')
    return overlay
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.isOpen) {
      this.close()
    }
  }
}

let instance: NavigationOverlay | null = null

function resetDetachedInstance(): void {
  if (!instance || instance.mounted) return

  instance.destroy()
  instance = null
}

function getInstance(): NavigationOverlay {
  resetDetachedInstance()

  if (!instance) {
    instance = new NavigationOverlay()
  }

  return instance
}

function initializeNavigation(): void {
  getInstance()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeNavigation, { once: true })
} else {
  initializeNavigation()
}

/** Toggle the full-screen navigation overlay open/closed. */
export function toggleNavigation(): void {
  getInstance().toggle()
}

/** Force-open the full-screen navigation overlay. */
export function openNavigation(): void {
  getInstance().open()
}

/** Force-close the full-screen navigation overlay. */
export function closeNavigation(): void {
  getInstance().close()
}

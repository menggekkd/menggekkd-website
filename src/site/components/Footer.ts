import { createElement } from 'react'
import { mountReactRoot, type ReactRootCleanup } from '../../shared/react/mountReactRoot.tsx'
import { FooterIsland } from './FooterIsland.tsx'

let footerHost: HTMLElement | null = null
let cleanupFooter: ReactRootCleanup | null = null

function resetDetachedFooter(): void {
  if (!footerHost || footerHost.isConnected) return

  cleanupFooter?.()
  cleanupFooter = null
  footerHost = null
}

function getFooterHost(): HTMLElement {
  resetDetachedFooter()

  if (footerHost) return footerHost

  const existing = document.querySelector<HTMLElement>('#site-footer')
  if (existing) {
    footerHost = existing
    footerHost.className = 'site-footer'
    return footerHost
  }

  const footer = document.createElement('footer')
  footer.id = 'site-footer'
  footer.className = 'site-footer'
  document.body.appendChild(footer)
  footerHost = footer

  return footerHost
}

export function mountFooter(): void {
  const host = getFooterHost()
  if (cleanupFooter) return

  cleanupFooter = mountReactRoot(host, createElement(FooterIsland))
}

export function hideFooter(): void {
  mountFooter()
  getFooterHost().style.display = 'none'
}

export function showFooter(): void {
  mountFooter()
  getFooterHost().style.display = ''
}

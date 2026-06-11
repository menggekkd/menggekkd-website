import { createElement } from 'react'
import { mountReactRoot, type ReactRootCleanup } from '../../shared/react/mountReactRoot.tsx'
import { mountBackToTop } from './BackToTop.ts'
import { HeaderIsland } from './HeaderIsland.tsx'

let headerHost: HTMLElement | null = null
let cleanupHeader: ReactRootCleanup | null = null

function resetDetachedHeader(): void {
  if (!headerHost || headerHost.isConnected) return

  cleanupHeader?.()
  cleanupHeader = null
  headerHost = null
}

function getHeaderHost(): HTMLElement {
  resetDetachedHeader()

  if (headerHost) return headerHost

  const existing = document.querySelector<HTMLElement>('#site-header')
  if (existing) {
    headerHost = existing
    headerHost.className = 'site-header'
    return headerHost
  }

  const header = document.createElement('header')
  header.id = 'site-header'
  header.className = 'site-header'
  document.body.insertAdjacentElement('afterbegin', header)
  headerHost = header

  return headerHost
}

function mountHeaderRoot(): void {
  const host = getHeaderHost()
  if (cleanupHeader) return

  cleanupHeader = mountReactRoot(host, createElement(HeaderIsland))
}

export function mountHeader(): void {
  mountHeaderRoot()
  mountBackToTop()
}

export function hideHeader(): void {
  mountHeaderRoot()
  getHeaderHost().style.display = 'none'
}

export function showHeader(): void {
  mountHeaderRoot()
  getHeaderHost().style.display = ''
}

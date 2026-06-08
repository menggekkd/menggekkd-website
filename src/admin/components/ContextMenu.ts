import { createElement, createRef, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { AdminContextMenuHost, type AdminContextMenuHostHandle } from '../react/AdminContextMenuHost.tsx'
import { mountReactIsland } from '../react/mountReactIsland.tsx'

export interface MenuItem {
  type?: 'item' | 'divider'
  label?: string
  icon?: string
  danger?: boolean
  disabled?: boolean
  keepOpen?: boolean
  action?: () => void
}

let contextMenuHost: HTMLElement | null = null
let contextMenuHandle: RefObject<AdminContextMenuHostHandle | null> | null = null
let listenersBound = false

function dismiss(): void {
  flushSync(() => {
    contextMenuHandle?.current?.dismiss()
  })
}

function ensureContextMenuHost(): AdminContextMenuHostHandle {
  if (contextMenuHost && !document.body.contains(contextMenuHost)) {
    contextMenuHost = null
    contextMenuHandle = null
  }

  if (!contextMenuHost) {
    contextMenuHost = document.createElement('div')
    document.body.appendChild(contextMenuHost)
    contextMenuHandle = createRef<AdminContextMenuHostHandle>()
    flushSync(() => {
      mountReactIsland(contextMenuHost!, createElement(AdminContextMenuHost, { ref: contextMenuHandle }))
    })
  }

  if (!listenersBound) {
    document.addEventListener('click', event => {
      if ((event.target as HTMLElement).closest('.admin-context-menu')) return
      dismiss()
    })
    document.addEventListener('scroll', dismiss, { passive: true })
    document.addEventListener('contextmenu', event => {
      if (!(event.target as HTMLElement).closest('.admin-context-menu')) dismiss()
    })
    listenersBound = true
  }

  if (!contextMenuHandle?.current) throw new Error('Admin context menu host is not mounted')
  return contextMenuHandle.current
}

export function createContextMenu() {
  return {
    show(x: number, y: number, items: MenuItem[]): void {
      requestAnimationFrame(() => {
        flushSync(() => {
          ensureContextMenuHost().show(x, y, items)
        })
      })
    },

    dismiss,
    dismissAll: dismiss,
  }
}

export { dismiss }

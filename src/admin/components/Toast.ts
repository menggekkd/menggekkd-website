import { createElement, createRef, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { AdminToastHost, type AdminToastHostHandle, type ToastType } from '../react/AdminToastHost.tsx'
import { mountReactIsland } from '../react/mountReactIsland.tsx'

let toastHost: HTMLElement | null = null
let toastHandle: RefObject<AdminToastHostHandle | null> | null = null

function ensureToastHost(): AdminToastHostHandle {
  if (toastHost && !document.body.contains(toastHost)) {
    toastHost = null
    toastHandle = null
  }

  if (!toastHost) {
    toastHost = document.createElement('div')
    document.body.appendChild(toastHost)
    toastHandle = createRef<AdminToastHostHandle>()
    flushSync(() => {
      mountReactIsland(toastHost!, createElement(AdminToastHost, { ref: toastHandle }))
    })
  }

  if (!toastHandle?.current) throw new Error('Admin toast host is not mounted')
  return toastHandle.current
}

export function showToast(message: string, type: ToastType = 'info'): void {
  flushSync(() => {
    ensureToastHost().showToast(message, type)
  })
}

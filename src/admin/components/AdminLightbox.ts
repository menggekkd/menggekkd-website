import { createElement, createRef, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { AdminLightboxHost, type AdminLightboxHostHandle } from '../react/AdminLightboxHost.tsx'
import type { ImageRecord } from '../utils/api.ts'
import { mountReactIsland } from '../react/mountReactIsland.tsx'

let lightboxHost: HTMLElement | null = null
let lightboxHandle: RefObject<AdminLightboxHostHandle | null> | null = null

function ensureLightboxHost(): AdminLightboxHostHandle {
  if (lightboxHost && !document.body.contains(lightboxHost)) {
    lightboxHost = null
    lightboxHandle = null
  }

  if (!lightboxHost) {
    lightboxHost = document.createElement('div')
    document.body.appendChild(lightboxHost)
    lightboxHandle = createRef<AdminLightboxHostHandle>()
    flushSync(() => {
      mountReactIsland(lightboxHost!, createElement(AdminLightboxHost, { ref: lightboxHandle }))
    })
  }

  if (!lightboxHandle?.current) throw new Error('Admin lightbox host is not mounted')
  return lightboxHandle.current
}

export function openAdminLightbox(images: ImageRecord[], startId: string): void {
  flushSync(() => {
    ensureLightboxHost().open(images, startId)
  })
}

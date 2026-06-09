import { createElement } from 'react'
import type { EmbedItem } from '../data/embeds.ts'
import { mountReactRoot, type ReactRootCleanup } from '../shared/react/mountReactRoot.tsx'
import { EmbedsGridIsland } from './EmbedsGridIsland.tsx'

export interface EmbedsGridOptions {
  title?: string
}

export type EmbedsGridCleanup = () => void

export function mountEmbedsGrid(
  container: HTMLElement,
  embeds: EmbedItem[],
  options: EmbedsGridOptions = {},
): EmbedsGridCleanup {
  if (!embeds.length) return () => {}

  const host = document.createElement('div')
  host.dataset.reactIsland = 'embeds-grid'
  container.appendChild(host)

  const cleanup: ReactRootCleanup = mountReactRoot(
    host,
    createElement(EmbedsGridIsland, {
      embeds,
      title: options.title,
    }),
  )

  return () => {
    cleanup()
    host.remove()
  }
}

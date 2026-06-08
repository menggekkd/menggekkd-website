import { createElement } from 'react'
import { ImageManagerIsland } from '../react/ImageManagerIsland.tsx'
import { mountReactIsland } from '../react/mountReactIsland.tsx'
import { initImageStore } from '../utils/api.ts'

export async function renderImageManager(container: HTMLElement): Promise<void> {
  mountReactIsland(container, createElement(ImageManagerIsland, { ready: false }))
  await initImageStore()
  mountReactIsland(container, createElement(ImageManagerIsland, { ready: true }))
}

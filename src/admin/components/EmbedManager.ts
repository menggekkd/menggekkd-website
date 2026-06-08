import { createElement } from 'react'
import { EmbedManagerIsland } from '../react/EmbedManagerIsland.tsx'
import { mountReactIsland } from '../react/mountReactIsland.tsx'

export async function renderEmbedManager(container: HTMLElement): Promise<void> {
  mountReactIsland(container, createElement(EmbedManagerIsland))
}

import { createElement } from 'react'
import { ArtworkManagerIsland } from '../react/ArtworkManagerIsland.tsx'
import { mountReactIsland } from '../react/mountReactIsland.tsx'

export async function renderArtworkManager(container: HTMLElement): Promise<void> {
  mountReactIsland(container, createElement(ArtworkManagerIsland))
}

import { createElement } from 'react'
import { AssetManagerIsland } from '../react/AssetManagerIsland.tsx'
import { mountReactIsland } from '../react/mountReactIsland.tsx'

export async function renderAssetManager(container: HTMLElement): Promise<void> {
  mountReactIsland(container, createElement(AssetManagerIsland))
}

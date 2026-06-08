import { createElement } from 'react'
import { WorkProcessManagerIsland } from '../react/WorkProcessManagerIsland.tsx'
import { mountReactIsland } from '../react/mountReactIsland.tsx'

export async function renderWorkProcessManager(container: HTMLElement): Promise<void> {
  mountReactIsland(container, createElement(WorkProcessManagerIsland))
}

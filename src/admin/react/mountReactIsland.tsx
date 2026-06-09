import type { ReactNode } from 'react'
import { mountReactRoot, unmountReactRoot } from '../../shared/react/index.ts'

export function mountReactIsland(container: HTMLElement, node: ReactNode): () => void {
  return mountReactRoot(container, node)
}

export function unmountReactIsland(container: HTMLElement): void {
  unmountReactRoot(container)
}

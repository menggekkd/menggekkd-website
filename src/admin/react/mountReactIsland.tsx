import type { ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'

const roots = new WeakMap<HTMLElement, Root>()

export function mountReactIsland(container: HTMLElement, node: ReactNode): () => void {
  unmountReactIsland(container)

  const root = createRoot(container)
  roots.set(container, root)
  root.render(node)

  return () => {
    if (roots.get(container) !== root) return
    roots.delete(container)
    root.unmount()
  }
}

export function unmountReactIsland(container: HTMLElement): void {
  const root = roots.get(container)
  if (!root) return

  root.unmount()
  roots.delete(container)
}

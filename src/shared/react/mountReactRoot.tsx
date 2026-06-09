import type { ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'

export type ReactRootCleanup = () => void
export type ReactRootContainer = Element | DocumentFragment

const roots = new WeakMap<ReactRootContainer, Root>()

export function mountReactRoot(container: ReactRootContainer, node: ReactNode): ReactRootCleanup {
  unmountReactRoot(container)

  const root = createRoot(container)
  roots.set(container, root)
  root.render(node)

  return () => {
    if (roots.get(container) !== root) return

    roots.delete(container)
    root.unmount()
  }
}

export function unmountReactRoot(container: ReactRootContainer): void {
  const root = roots.get(container)
  if (!root) return

  root.unmount()
  roots.delete(container)
}

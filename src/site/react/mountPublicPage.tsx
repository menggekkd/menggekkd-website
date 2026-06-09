import type { ReactNode } from 'react'
import {
  mountReactRoot,
  type ReactRootCleanup,
  type ReactRootContainer,
} from '../../shared/react/mountReactRoot.tsx'

export interface MountPublicPageOptions {
  container?: ReactRootContainer
}

export function mountPublicPage(
  node: ReactNode,
  { container = getDefaultPublicContainer() }: MountPublicPageOptions = {},
): ReactRootCleanup {
  return mountReactRoot(container, node)
}

function getDefaultPublicContainer(): Element {
  const container = document.querySelector('#app')
  if (!container) {
    throw new Error('mountPublicPage expected a #app container.')
  }

  return container
}

import { createElement } from 'react'
import { DocumentManagerIsland, fetchDocumentFolders } from '../react/DocumentManagerIsland.tsx'
import { mountReactIsland } from '../react/mountReactIsland.tsx'

export async function renderDocumentManager(container: HTMLElement): Promise<void> {
  mountReactIsland(container, createElement(DocumentManagerIsland, { initialFolders: [] }))
  const folders = await fetchDocumentFolders('docs')
  mountReactIsland(container, createElement(DocumentManagerIsland, { initialFolders: folders }))
}

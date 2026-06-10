import { createElement } from 'react'
import { DocumentManagerIsland, fetchDocumentFolders } from '../react/DocumentManagerIsland.tsx'
import { mountReactIsland } from '../react/mountReactIsland.tsx'

export async function renderDocumentManager(container: HTMLElement): Promise<void> {
  const folders = await fetchDocumentFolders('docs').catch(() => [])
  mountReactIsland(container, createElement(DocumentManagerIsland, { initialFolders: folders }))
}

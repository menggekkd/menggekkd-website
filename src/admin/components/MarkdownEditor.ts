import { createElement } from 'react'
import { MarkdownEditorIsland } from '../react/MarkdownEditorIsland.tsx'
import { mountReactIsland } from '../react/mountReactIsland.tsx'

export async function renderMarkdownEditor(container: HTMLElement): Promise<void> {
  mountReactIsland(container, createElement(MarkdownEditorIsland))
}

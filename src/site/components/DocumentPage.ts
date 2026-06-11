import { createElement } from 'react'
import { mountHeader } from './Header.ts'
import { mountFooter } from './Footer.ts'
import { DocumentPageIsland } from './DocumentPageIsland.tsx'
import { getLang, getLocalized, type LocalizedString } from '../../data/i18n.ts'
import type { IDocumentData, IDocumentMeta } from '../../data/document.ts'
import { mountReactRoot } from '../../shared/react/mountReactRoot.tsx'

export interface DocumentPageOptions {
  canonicalPath?: string
  metaRenderer?: (meta: IDocumentMeta, data: IDocumentData) => HTMLElement
  section?: string
}

export type DocumentPageCleanup = () => void

const activeDocumentRenders = new WeakMap<HTMLElement, symbol>()

function localText(value?: LocalizedString): string {
  return value ? getLocalized(value) : ''
}

function formatDocumentDate(meta: IDocumentMeta): string {
  const displayDate = localText(meta.dateDisplay)
  if (displayDate) return displayDate
  if (!meta.date) return ''

  const date = new Date(meta.date)
  if (Number.isNaN(date.getTime())) return meta.date

  return new Intl.DateTimeFormat(getLang() === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date)
}

function appendIfText(parent: HTMLElement, tag: keyof HTMLElementTagNameMap, className: string, text: string): HTMLElement | null {
  if (!text) return null
  const element = document.createElement(tag)
  element.className = className
  element.textContent = text
  parent.appendChild(element)
  return element
}

export function renderDocumentMeta(meta: IDocumentMeta): HTMLElement {
  const metaSection = document.createElement('header')
  metaSection.className = 'doc-meta-section'

  appendIfText(metaSection, 'p', 'doc-eyebrow', localText(meta.eyebrow))

  const title = document.createElement('h1')
  title.className = 'doc-title'
  title.textContent = localText(meta.title)
  metaSection.appendChild(title)

  appendIfText(metaSection, 'p', 'doc-summary', localText(meta.summary))

  const dateText = formatDocumentDate(meta)
  if (dateText) {
    const dateRow = document.createElement('div')
    dateRow.className = 'doc-meta'

    const metaLabel = document.createElement('span')
    metaLabel.className = 'doc-meta-label'
    metaLabel.textContent = localText(meta.dateLabel) || 'Last updated'

    const metaDate = document.createElement('time')
    if (meta.date) metaDate.dateTime = meta.date
    metaDate.textContent = dateText

    dateRow.append(metaLabel, metaDate)
    metaSection.appendChild(dateRow)
  }

  if (meta.badges?.length) {
    const badges = document.createElement('div')
    badges.className = 'doc-badges'
    meta.badges.forEach(badge => appendIfText(badges, 'span', 'doc-badge', localText(badge)))
    metaSection.appendChild(badges)
  }

  if (meta.items?.length) {
    const items = document.createElement('dl')
    items.className = 'doc-meta-items'
    meta.items.forEach(item => {
      const label = localText(item.label)
      const value = localText(item.value)
      if (!label && !value) return

      const wrapper = document.createElement('div')
      wrapper.className = 'doc-meta-item'

      const term = document.createElement('dt')
      term.className = 'doc-meta-item-label'
      term.textContent = label

      const description = document.createElement('dd')
      description.className = 'doc-meta-item-value'
      description.textContent = value

      wrapper.append(term, description)
      items.appendChild(wrapper)
    })
    metaSection.appendChild(items)
  }

  return metaSection
}

export function initDocumentPage(data: IDocumentData, options: DocumentPageOptions = {}): void {
  mountHeader()
  mountFooter()

  const app = document.getElementById('app')!
  app.className = 'doc-page'
  app.innerHTML = ''
  renderDocumentPageContent(app, data, options)
}

export function renderDocumentPageContent(
  container: HTMLElement,
  data: IDocumentData,
  options: DocumentPageOptions = {},
): DocumentPageCleanup {
  const renderToken = Symbol('document-render')
  activeDocumentRenders.set(container, renderToken)

  const cleanupRoot = mountReactRoot(container, createElement(DocumentPageIsland, {
    data,
    ...options,
  }))

  return () => {
    if (activeDocumentRenders.get(container) !== renderToken) {
      cleanupRoot()
      return
    }

    activeDocumentRenders.delete(container)
    cleanupRoot()
    container.innerHTML = ''
  }
}

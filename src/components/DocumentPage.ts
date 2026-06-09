import { mountHeader } from './Header.ts'
import { mountFooter } from './Footer.ts'
import { DocumentTOC } from './DocumentTOC.ts'
import { getLang, getLocalized, type LocalizedString } from '../data/i18n.ts'
import { t, sectionLabel } from '../docs/i18n.ts'
import type { IDocumentData, IDocumentMeta } from '../data/document.ts'
import { updateSEO } from '../utils/seo.ts'
import { setupCodeBlockCopy } from '../utils/codeCopy.ts'

export interface DocumentPageOptions {
  canonicalPath?: string
  metaRenderer?: (meta: IDocumentMeta, data: IDocumentData) => HTMLElement
  section?: string
}

export type DocumentPageCleanup = () => void

const SECTION_ICONS: Record<string, string> = {
  docs: 'fa-solid fa-file-lines', blog: 'fa-solid fa-pen-to-square',
  wiki: 'fa-solid fa-book', lab: 'fa-solid fa-flask', projects: 'fa-solid fa-cubes',
}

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
  container.innerHTML = ''
  const shell = document.createElement('div')
  shell.className = 'doc-shell'

  // ── Back navigation ──────────────────────────────────────────────────
  const section = options.section
  if (section) {
    const nav = document.createElement('nav')
    nav.className = 'doc-back-nav'
    const icon = SECTION_ICONS[section] || 'fa-solid fa-file-lines'
    const label = sectionLabel(section)
    nav.innerHTML = `
      <a href="/" class="doc-back-btn"><i class="fa-solid fa-house"></i> <span>${t('nav.home')}</span></a>
      <i class="fa-solid fa-chevron-right doc-back-arrow"></i>
      <a href="/${section}" class="doc-back-btn"><i class="${icon}"></i> <span>${label}</span></a>
    `
    shell.appendChild(nav)
  }

  const metaSection = options.metaRenderer
    ? options.metaRenderer(data.meta, data)
    : renderDocumentMeta(data.meta)

  const divider = document.createElement('div')
  divider.className = 'doc-section-divider'
  divider.setAttribute('aria-hidden', 'true')

  const contentRow = document.createElement('div')
  contentRow.className = 'doc-content-row'

  const main = document.createElement('main')
  main.className = 'doc-main'
  main.id = 'doc-main'

  const markdownBody = document.createElement('div')
  markdownBody.className = 'markdown-body'
  markdownBody.innerHTML = localText(data.content)
  setupCodeBlockCopy(markdownBody)

  main.appendChild(markdownBody)

  const sidebar = document.createElement('aside')
  sidebar.className = 'doc-sidebar'
  sidebar.id = 'doc-sidebar'
  sidebar.setAttribute('aria-label', 'Table of contents')

  contentRow.append(main, sidebar)
  shell.append(metaSection, divider, contentRow)
  container.appendChild(shell)

  const toc = new DocumentTOC(markdownBody, sidebar)

  updateSEO({
    title: localText(data.meta.title),
    description: localText(data.meta.summary),
    canonicalPath: data.seo?.canonicalPath ?? options.canonicalPath ?? '/document',
    type: data.seo?.type ?? 'article',
    image: data.seo?.image,
  })

  return () => {
    toc.destroy()
    container.innerHTML = ''
  }
}

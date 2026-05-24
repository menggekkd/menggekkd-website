import { mountHeader } from './Header.ts'
import { mountFooter } from './Footer.ts'
import { DocumentTOC } from './DocumentTOC.ts'
import { getLang, getLocalized, type LocalizedString } from '../data/i18n.ts'
import type { IDocumentData, IDocumentMeta } from '../data/document.ts'
import { updateSEO } from '../utils/seo.ts'

export interface DocumentPageOptions {
  canonicalPath?: string
  metaRenderer?: (meta: IDocumentMeta, data: IDocumentData) => HTMLElement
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

async function writeClipboardText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      // Some embedded/local browser contexts expose Clipboard API but reject it.
      // Fall back to the older selection-based copy path below.
    }
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', 'true')
  textarea.style.position = 'fixed'
  textarea.style.inset = '0 auto auto 0'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  const copied = document.execCommand('copy')
  textarea.remove()
  if (!copied) throw new Error('Copy command rejected')
}

export function setupCodeBlockCopy(root: HTMLElement): void {
  const copyText = getLang() === 'zh' ? '复制' : 'Copy'
  const copiedText = getLang() === 'zh' ? '已复制' : 'Copied'
  const errorText = getLang() === 'zh' ? '失败' : 'Failed'

  root.querySelectorAll<HTMLButtonElement>('[data-copy-code]').forEach(button => {
    const label = button.querySelector<HTMLElement>('[data-copy-label]')
    if (label) label.textContent = copyText
    button.setAttribute('aria-label', copyText)

    button.addEventListener('click', async () => {
      const codeBlock = button.closest('.doc-code-block')
      const code = codeBlock?.querySelector('code')
      const codeText = code?.textContent ?? ''

      if (!codeText) return

      try {
        await writeClipboardText(codeText)
        if (label) label.textContent = copiedText
        button.classList.add('is-copied')
      } catch {
        if (label) label.textContent = errorText
        button.classList.add('is-error')
      }

      window.setTimeout(() => {
        if (label) label.textContent = copyText
        button.classList.remove('is-copied', 'is-error')
      }, 1600)
    })
  })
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

  const shell = document.createElement('div')
  shell.className = 'doc-shell'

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
  app.appendChild(shell)

  new DocumentTOC(markdownBody, sidebar)

  updateSEO({
    title: localText(data.meta.title),
    description: localText(data.meta.summary),
    canonicalPath: data.seo?.canonicalPath ?? options.canonicalPath ?? '/document',
    type: data.seo?.type ?? 'article',
    image: data.seo?.image,
  })
}

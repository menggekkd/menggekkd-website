import { useEffect, useLayoutEffect, useRef, type ReactElement } from 'react'
import { DocumentTOC } from './DocumentTOC.ts'
import { getLang, getLocalized, type LocalizedString } from '../../data/i18n.ts'
import { t, sectionLabel } from '../../docs/i18n.ts'
import type { IDocumentData, IDocumentMeta } from '../../data/document.ts'
import { updateSEO } from '../../utils/seo.ts'
import { setupCodeBlockCopy } from '../../utils/codeCopy.ts'
import { buildDocsPath, buildDocsSectionHref } from '../../docs/routing.ts'

export interface DocumentPageIslandProps {
  data: IDocumentData
  canonicalPath?: string
  metaRenderer?: (meta: IDocumentMeta, data: IDocumentData) => HTMLElement
  section?: string
}

const SECTION_ICONS: Record<string, string> = {
  docs: 'fa-solid fa-file-lines',
  blog: 'fa-solid fa-pen-to-square',
  wiki: 'fa-solid fa-book',
  lab: 'fa-solid fa-flask',
  projects: 'fa-solid fa-cubes',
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

export function DocumentPageIsland({
  data,
  canonicalPath,
  metaRenderer,
  section,
}: DocumentPageIslandProps): ReactElement {
  const dividerRef = useRef<HTMLDivElement>(null)
  const markdownBodyRef = useRef<HTMLDivElement>(null)
  const sidebarRef = useRef<HTMLElement>(null)
  const title = localText(data.meta.title)
  const summary = localText(data.meta.summary)
  const contentHtml = localText(data.content)

  useLayoutEffect(() => {
    if (!metaRenderer) return undefined

    const divider = dividerRef.current
    if (!divider?.parentElement) return undefined

    const metaElement = metaRenderer(data.meta, data)
    divider.parentElement.insertBefore(metaElement, divider)

    return () => {
      metaElement.remove()
    }
  }, [data, metaRenderer])

  useEffect(() => {
    const markdownBody = markdownBodyRef.current
    const sidebar = sidebarRef.current
    if (!markdownBody || !sidebar) return undefined

    setupCodeBlockCopy(markdownBody)
    const toc = new DocumentTOC(markdownBody, sidebar)

    return () => {
      toc.destroy()
    }
  }, [contentHtml])

  useEffect(() => {
    updateSEO({
      title,
      description: summary,
      canonicalPath: data.seo?.canonicalPath ?? canonicalPath ?? '/document',
      type: data.seo?.type ?? 'article',
      image: data.seo?.image,
    })
  }, [canonicalPath, data.seo?.canonicalPath, data.seo?.image, data.seo?.type, summary, title])

  return (
    <div className="doc-shell">
      {section ? <DocumentBackNav section={section} /> : null}
      {metaRenderer
        ? null
        : <DocumentMetaSection meta={data.meta} />}
      <div ref={dividerRef} className="doc-section-divider" aria-hidden="true" />
      <div className="doc-content-row">
        <main className="doc-main" id="doc-main">
          <div
            ref={markdownBodyRef}
            className="markdown-body"
            dangerouslySetInnerHTML={{ __html: contentHtml }}
          />
        </main>
        <aside
          ref={sidebarRef}
          className="doc-sidebar"
          id="doc-sidebar"
          aria-label="Table of contents"
        />
      </div>
    </div>
  )
}

function DocumentBackNav({ section }: { section: string }): ReactElement {
  const icon = SECTION_ICONS[section] || 'fa-solid fa-file-lines'

  return (
    <nav className="doc-back-nav">
      <a href={buildDocsPath()} className="doc-back-btn">
        <i className="fa-solid fa-house" />
        <span>{t('nav.home')}</span>
      </a>
      <i className="fa-solid fa-chevron-right doc-back-arrow" />
      <a href={buildDocsSectionHref(section)} className="doc-back-btn">
        <i className={icon} />
        <span>{sectionLabel(section)}</span>
      </a>
    </nav>
  )
}

function DocumentMetaSection({ meta }: { meta: IDocumentMeta }): ReactElement {
  const eyebrow = localText(meta.eyebrow)
  const title = localText(meta.title)
  const summary = localText(meta.summary)
  const dateText = formatDocumentDate(meta)
  const dateLabel = localText(meta.dateLabel) || 'Last updated'
  const badges = meta.badges
    ?.map(localText)
    .filter(Boolean) ?? []
  const items = meta.items
    ?.map(item => ({
      label: localText(item.label),
      value: localText(item.value),
    }))
    .filter(item => item.label || item.value) ?? []

  return (
    <header className="doc-meta-section">
      {eyebrow ? <p className="doc-eyebrow">{eyebrow}</p> : null}
      <h1 className="doc-title">{title}</h1>
      {summary ? <p className="doc-summary">{summary}</p> : null}
      {dateText ? (
        <div className="doc-meta">
          <span className="doc-meta-label">{dateLabel}</span>
          <time dateTime={meta.date}>{dateText}</time>
        </div>
      ) : null}
      {badges.length ? (
        <div className="doc-badges">
          {badges.map(badge => <span key={badge} className="doc-badge">{badge}</span>)}
        </div>
      ) : null}
      {items.length ? (
        <dl className="doc-meta-items">
          {items.map((item, index) => (
            <div key={`${item.label}-${item.value}-${index}`} className="doc-meta-item">
              <dt className="doc-meta-item-label">{item.label}</dt>
              <dd className="doc-meta-item-value">{item.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </header>
  )
}

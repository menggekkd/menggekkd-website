import type { ReactElement } from 'react'
import { t } from '../../i18n.ts'
import { inferLabStatus, type SectionModelDoc } from '../../sectionModels.ts'
import { getLocalizedText, sectionIconFA } from '../../presentation.ts'
import { buildDocsDocumentHref } from '../../routing.ts'
import { BadgeList } from './BadgeList.tsx'

export function DocCard({ doc, folderIds, section }: { doc: SectionModelDoc; folderIds?: string[]; section: string }): ReactElement {
  return (
    <a href={buildDocsDocumentHref(section, doc.slug)} className="dp-doc-card" data-folder-ids={folderIds && folderIds.length > 0 ? folderIds.join(',') : undefined}>
      <div className="dp-doc-card-icon"><i className="fa-solid fa-file-lines" /></div>
      <div className="dp-doc-card-body">
        <h3 className="dp-doc-card-title">{getLocalizedText(doc.meta.title, doc.slug)}</h3>
        {doc.meta.summary ? <p className="dp-doc-card-summary">{getLocalizedText(doc.meta.summary)}</p> : null}
      </div>
      <div className="dp-doc-card-footer">
        {doc.meta.date ? <span><i className="fa-regular fa-calendar" /> {doc.meta.date}</span> : null}
        <BadgeList badges={doc.meta.badges} />
      </div>
    </a>
  )
}

export function BlogCard({ doc, section }: { doc: SectionModelDoc; section: string }): ReactElement {
  return (
    <a href={buildDocsDocumentHref(section, doc.slug)} className="dp-blog-card" data-folder-ids={doc.folders ? doc.folders.join(',') : undefined}>
      <div className="dp-blog-card-thumb"><i className="fa-solid fa-newspaper" /></div>
      <div className="dp-blog-card-body">
        <div className="dp-blog-card-header">
          <span><i className="fa-regular fa-calendar" /> {doc.meta.date || new Date(doc.updatedAt).toLocaleDateString()}</span>
        </div>
        <h3 className="dp-blog-card-title">{getLocalizedText(doc.meta.title, doc.slug)}</h3>
        {doc.meta.summary ? <p className="dp-blog-card-summary">{getLocalizedText(doc.meta.summary)}</p> : null}
        <div className="dp-blog-card-footer">
          <BadgeList badges={doc.meta.badges} accent />
        </div>
      </div>
    </a>
  )
}

export function WikiCategory({ category, docs, icon = 'fa-solid fa-folder-open', section }: { category: string; docs: SectionModelDoc[]; icon?: string; section: string }): ReactElement {
  return (
    <div className="dp-wiki-category">
      <div className="dp-wiki-cat-header">
        <i className={icon} />
        <h3 className="dp-wiki-cat-title">{category}</h3>
        <span className="dp-wiki-cat-count">{docs.length}</span>
      </div>
      <div className="dp-wiki-links">
        {docs.map(doc => (
          <a href={buildDocsDocumentHref(section, doc.slug)} className="dp-wiki-link" key={doc.slug}>
            <span className="dp-wiki-link-bullet" />
            <span className="dp-wiki-link-title">{getLocalizedText(doc.meta.title, doc.slug)}</span>
            {doc.meta.date ? <span className="dp-wiki-link-date">{doc.meta.date}</span> : null}
          </a>
        ))}
      </div>
    </div>
  )
}

export function LabCard({ doc, section }: { doc: SectionModelDoc; section: string }): ReactElement {
  const status = inferLabStatus(doc)
  const statusLabel = status.key ? t(`lab.status.${status.key}`) : ''

  return (
    <a href={buildDocsDocumentHref(section, doc.slug)} className="dp-lab-card">
      <div className="dp-lab-card-header">
        <div className="dp-lab-card-icon"><i className="fa-solid fa-flask" /></div>
        {statusLabel ? <span className={`dp-lab-card-status ${status.className}`}>{statusLabel}</span> : null}
      </div>
      <div className="dp-lab-card-body">
        <h3 className="dp-lab-card-title">{getLocalizedText(doc.meta.title, doc.slug)}</h3>
        {doc.meta.summary ? <p className="dp-lab-card-desc">{getLocalizedText(doc.meta.summary)}</p> : null}
      </div>
      <div className="dp-lab-card-footer">
        {doc.meta.badges && doc.meta.badges.length > 0 ? <BadgeList badges={doc.meta.badges} /> : <span />}
      </div>
    </a>
  )
}

export function ProjectCard({ doc, section }: { doc: SectionModelDoc; section: string }): ReactElement {
  return (
    <a href={buildDocsDocumentHref(section, doc.slug)} className="dp-project-card">
      <div className="dp-project-card-cover"><i className={sectionIconFA(section)} style={{ opacity: 0.3 }} /></div>
      <div className="dp-project-card-body">
        <h3 className="dp-project-card-title">{getLocalizedText(doc.meta.title, doc.slug)}</h3>
        {doc.meta.summary ? <p className="dp-project-card-desc">{getLocalizedText(doc.meta.summary)}</p> : null}
        <div className="dp-project-card-footer">
          <span>{doc.meta.date ? <><i className="fa-regular fa-calendar" /> {doc.meta.date}</> : null}</span>
          <BadgeList badges={doc.meta.badges} accent />
        </div>
      </div>
    </a>
  )
}

import { type KeyboardEvent, type ReactElement, useEffect } from 'react'
import { t, sectionDesc, sectionLabel, unitLabel } from '../i18n.ts'
import {
  groupBlogDocsByYear,
  groupDocsByRootFolder,
  groupWikiDocsByCategory,
  inferLabStatus,
  sortDocsByDateDesc,
  type SectionModelDoc,
  type SectionModelFolder,
} from '../sectionModels.ts'
import { getLocalizedText, sectionIconFA } from '../presentation.ts'

export interface SectionPageProps {
  section: string
  docs: SectionModelDoc[]
  folders: SectionModelFolder[]
}

export function SectionPage({ section, docs, folders }: SectionPageProps): ReactElement {
  if (docs.length === 0) {
    return (
      <div className="doc-portal">
        <SectionHeader section={section} subtitle={`${getSectionSubtitle(section)} · 0 ${getUnitForSection(section, 0)}`} />
        <EmptyState section={section} />
        <SectionFooter section={section} />
      </div>
    )
  }

  if (section === 'blog') return <BlogSection docs={docs} folders={folders} section={section} />
  if (section === 'wiki') return <WikiSection docs={docs} folders={folders} section={section} />
  if (section === 'lab') return <LabSection docs={docs} section={section} />
  if (section === 'projects') return <ProjectsSection docs={docs} section={section} />
  return <DocsSection docs={docs} folders={folders} section={section} />
}

function SectionHeader({ section, subtitle }: { section: string; subtitle: string }): ReactElement {
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key !== 'Enter') return
    const query = event.currentTarget.value.trim()
    if (query) window.location.href = `/search?q=${encodeURIComponent(query)}&section=${section}`
  }

  return (
    <div className="dp-hero-banner">
      <div className="dp-hero-banner-inner">
        <div className="dp-section-back-nav">
          <a href="/" className="doc-back-btn"><i className="fa-solid fa-house" /> <span>{t('nav.home')}</span></a>
          <i className="fa-solid fa-chevron-right doc-back-arrow" />
          <a href={`/${section}`} className="doc-back-btn is-current"><i className={sectionIconFA(section)} /> <span>{sectionLabel(section)}</span></a>
        </div>
        <div className="dp-section-hero">
          <div className="dp-section-hero-icon"><i className={sectionIconFA(section)} /></div>
          <div className="dp-section-hero-text">
            <h1>{sectionLabel(section)}</h1>
            <p>{subtitle}</p>
          </div>
        </div>
        <div className="dp-section-search" id="dp-section-search">
          <i className="fa-solid fa-magnifying-glass" />
          <input className="dp-section-search-input" type="text" placeholder={t('list.search', { section: sectionLabel(section) })} onKeyDown={handleKeyDown} />
        </div>
      </div>
    </div>
  )
}

function SectionFooter({ section }: { section: string }): ReactElement {
  return <footer className="dp-footer-note"><p><a href="/"><i className="fa-solid fa-house" /> {t('nav.home')}</a> · {sectionLabel(section)}</p></footer>
}

function EmptyState({ section }: { section: string }): ReactElement {
  return (
    <div className="dp-content-shell">
      <section className="dp-section">
        <div className="dp-empty">
          <i className={sectionIconFA(section)} />
          <h3>{t('list.emptyTitle')}</h3>
          <p dangerouslySetInnerHTML={{ __html: t('list.emptyDesc', { section: sectionLabel(section) }) }} />
        </div>
      </section>
    </div>
  )
}

function DocsSection({ docs, folders, section }: SectionPageProps): ReactElement {
  const { rootFolders, byFolder, uncategorized } = groupDocsByRootFolder(docs, folders)

  return (
    <div className="doc-portal">
      <SectionHeader section={section} subtitle={`${sectionDesc(section)} · ${docs.length} ${unitLabel('document', docs.length)}`} />
      <div className="dp-content-shell">
        <div className="dp-docs-layout">
          <FolderSidebar
            allLabel={t('folder.allDocs')}
            allCount={docs.length}
            byFolder={byFolder}
            folders={folders}
            iconSize="0.75rem"
            rootFolders={rootFolders}
            uncatIconSize="0.75rem"
            uncategorized={uncategorized}
          />
          <main className="dp-docs-main">
            <div className="dp-doc-list" id="dp-doc-grid">
              {docs.map(doc => <DocCard doc={doc} section={section} folderIds={doc.folders || []} key={doc.slug} />)}
            </div>
          </main>
        </div>
        <SectionFooter section={section} />
      </div>
    </div>
  )
}

function BlogSection({ docs, folders, section }: SectionPageProps): ReactElement {
  const { sorted, byYear, years } = groupBlogDocsByYear(docs)
  const { rootFolders, byFolder, uncategorized } = groupDocsByRootFolder(sorted, folders)

  return (
    <div className="doc-portal">
      <SectionHeader section={section} subtitle={`${t('blog.subtitle')} · ${docs.length} ${unitLabel('post', docs.length)}`} />
      <div className="dp-content-shell">
        <div className="dp-blog-layout">
          <FolderSidebar
            allLabel={t('folder.allPosts')}
            allCount={docs.length}
            byFolder={byFolder}
            folders={folders}
            iconSize="0.7rem"
            rootFolders={rootFolders}
            uncatIconSize="0.7rem"
            uncategorized={uncategorized}
          />
          <main className="dp-blog-main" id="dp-blog-main">
            {years.map(year => (
              <section className="dp-blog-year" id={`blog-y-${year}`} key={year}>
                <h2 className="dp-blog-year-title">{year}</h2>
                <div className="dp-blog-grid">
                  {(byYear.get(year) || []).map(doc => <BlogCard doc={doc} section={section} key={doc.slug} />)}
                </div>
              </section>
            ))}
          </main>
          <BlogTimeline years={years} />
        </div>
        <SectionFooter section={section} />
      </div>
    </div>
  )
}

function WikiSection({ docs, folders, section }: SectionPageProps): ReactElement {
  const { byCategory, uncategorized } = groupWikiDocsByCategory(docs, folders)

  return (
    <div className="doc-portal">
      <SectionHeader section={section} subtitle={`${t('wiki.subtitle')} · ${docs.length} ${unitLabel('entry', docs.length)}`} />
      <div className="dp-content-shell">
        <section className="dp-section">
          <div className="dp-wiki-grid">
            {[...byCategory.entries()].map(([category, items]) => (
              <WikiCategory category={category} docs={items} section={section} key={category} />
            ))}
            {uncategorized.length > 0 ? <WikiCategory category="Uncategorized" docs={uncategorized} section={section} icon="fa-solid fa-ellipsis" /> : null}
          </div>
        </section>
        <SectionFooter section={section} />
      </div>
    </div>
  )
}

function LabSection({ docs, section }: { docs: SectionModelDoc[]; section: string }): ReactElement {
  return (
    <div className="doc-portal">
      <SectionHeader section={section} subtitle={`${t('lab.subtitle')} · ${docs.length} ${unitLabel('project', docs.length)}`} />
      <div className="dp-content-shell">
        <section className="dp-section">
          <div className="dp-lab-grid">
            {docs.map(doc => <LabCard doc={doc} section={section} key={doc.slug} />)}
          </div>
        </section>
        <SectionFooter section={section} />
      </div>
    </div>
  )
}

function ProjectsSection({ docs, section }: { docs: SectionModelDoc[]; section: string }): ReactElement {
  const sorted = sortDocsByDateDesc(docs)

  return (
    <div className="doc-portal">
      <SectionHeader section={section} subtitle={`${t('projects.subtitle')} · ${docs.length} ${unitLabel('project', docs.length)}`} />
      <div className="dp-content-shell">
        <section className="dp-section">
          <div className="dp-projects-grid">
            {sorted.map(doc => <ProjectCard doc={doc} section={section} key={doc.slug} />)}
          </div>
        </section>
        <SectionFooter section={section} />
      </div>
    </div>
  )
}

function FolderSidebar({
  allCount,
  allLabel,
  byFolder,
  folders,
  iconSize,
  rootFolders,
  uncatIconSize,
  uncategorized,
}: {
  allCount: number
  allLabel: string
  byFolder: Map<string, SectionModelDoc[]>
  folders: SectionModelFolder[]
  iconSize: string
  rootFolders: SectionModelFolder[]
  uncatIconSize: string
  uncategorized: SectionModelDoc[]
}): ReactElement {
  return (
    <aside className="dp-docs-sidebar">
      <div className="dp-sidebar-header">
        <h3><i className="fa-solid fa-layer-group" /> {t('folder.title')}</h3>
        <span className="dp-sidebar-header-count">{rootFolders.length}</span>
      </div>
      <ul className="dp-sidebar-tree">
        {rootFolders.map(folder => (
          <FolderTreeItem byFolder={byFolder} folder={folder} folders={folders} iconSize={iconSize} key={folder.id} />
        ))}
        {uncategorized.length > 0 ? (
          <li className="dp-sidebar-folder has-docs">
            <span className="dp-sidebar-folder-link" data-folder-id="__uncat__">
              <i className="fa-solid fa-ellipsis" style={{ color: 'var(--color-text-disabled)', fontSize: uncatIconSize }} />
              <span>{t('folder.uncategorized')}</span>
              <span className="dp-sidebar-count">{uncategorized.length}</span>
            </span>
          </li>
        ) : null}
      </ul>
      {allCount > 0 ? (
        <div className="dp-sidebar-all">
          <span className="dp-sidebar-folder-link is-active" data-folder-id="__all__">
            <i className="fa-solid fa-grid-2" style={{ fontSize: iconSize }} />
            <span>{allLabel}</span>
            <span className="dp-sidebar-count">{allCount}</span>
          </span>
        </div>
      ) : null}
    </aside>
  )
}

function FolderTreeItem({
  byFolder,
  folder,
  folders,
  iconSize,
}: {
  byFolder: Map<string, SectionModelDoc[]>
  folder: SectionModelFolder
  folders: SectionModelFolder[]
  iconSize: string
}): ReactElement {
  const count = (byFolder.get(folder.id) || []).length
  const children = folders.filter(child => child.parentId === folder.id)

  return (
    <li className={`dp-sidebar-folder${count > 0 ? ' has-docs' : ''}`}>
      <span className="dp-sidebar-folder-link" data-folder-id={folder.id}>
        <i className={`fa-solid fa-folder${count > 0 ? '-open' : ''}`} style={{ color: 'var(--color-accent)', fontSize: iconSize }} />
        <span>{folder.name}</span>
        {count > 0 ? <span className="dp-sidebar-count">{count}</span> : null}
      </span>
      {children.length > 0 ? (
        <ul className="dp-sidebar-sub">
          {children.map(child => <FolderTreeItem byFolder={byFolder} folder={child} folders={folders} iconSize={iconSize} key={child.id} />)}
        </ul>
      ) : null}
    </li>
  )
}

function BlogTimeline({ years }: { years: string[] }): ReactElement {
  useEffect(() => {
    const updateActive = (): void => {
      const items = document.querySelectorAll<HTMLElement>('.dp-timeline-item')
      const sections = document.querySelectorAll<HTMLElement>('.dp-blog-year')
      let activeYear = ''
      for (const section of sections) {
        const rect = section.getBoundingClientRect()
        if (rect.top <= window.innerHeight * 0.4) {
          activeYear = section.id.replace('blog-y-', '')
        }
      }
      items.forEach(item => {
        item.classList.toggle('is-active', item.dataset.year === activeYear)
      })
    }

    window.addEventListener('scroll', updateActive, { passive: true })
    updateActive()
    return () => window.removeEventListener('scroll', updateActive)
  }, [years])

  function handleClick(year: string): void {
    document.getElementById(`blog-y-${year}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <nav className="dp-timeline" id="dp-timeline">
      <div className="dp-timeline-track">
        {years.map(year => (
          <a
            href={`#blog-y-${year}`}
            className="dp-timeline-item"
            data-year={year}
            key={year}
            onClick={event => {
              event.preventDefault()
              handleClick(year)
            }}
          >
            <span className="dp-timeline-dot" />
            <span className="dp-timeline-label">{year}</span>
          </a>
        ))}
      </div>
    </nav>
  )
}

function DocCard({ doc, folderIds, section }: { doc: SectionModelDoc; folderIds?: string[]; section: string }): ReactElement {
  return (
    <a href={`/${section}/${doc.slug}`} className="dp-doc-card" data-folder-ids={folderIds && folderIds.length > 0 ? folderIds.join(',') : undefined}>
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

function BlogCard({ doc, section }: { doc: SectionModelDoc; section: string }): ReactElement {
  return (
    <a href={`/${section}/${doc.slug}`} className="dp-blog-card" data-folder-ids={doc.folders ? doc.folders.join(',') : undefined}>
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

function WikiCategory({ category, docs, icon = 'fa-solid fa-folder-open', section }: { category: string; docs: SectionModelDoc[]; icon?: string; section: string }): ReactElement {
  return (
    <div className="dp-wiki-category">
      <div className="dp-wiki-cat-header">
        <i className={icon} />
        <h3 className="dp-wiki-cat-title">{category}</h3>
        <span className="dp-wiki-cat-count">{docs.length}</span>
      </div>
      <div className="dp-wiki-links">
        {docs.map(doc => (
          <a href={`/${section}/${doc.slug}`} className="dp-wiki-link" key={doc.slug}>
            <span className="dp-wiki-link-bullet" />
            <span className="dp-wiki-link-title">{getLocalizedText(doc.meta.title, doc.slug)}</span>
            {doc.meta.date ? <span className="dp-wiki-link-date">{doc.meta.date}</span> : null}
          </a>
        ))}
      </div>
    </div>
  )
}

function LabCard({ doc, section }: { doc: SectionModelDoc; section: string }): ReactElement {
  const status = inferLabStatus(doc)
  const statusLabel = status.key ? t(`lab.status.${status.key}`) : ''

  return (
    <a href={`/${section}/${doc.slug}`} className="dp-lab-card">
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

function ProjectCard({ doc, section }: { doc: SectionModelDoc; section: string }): ReactElement {
  return (
    <a href={`/${section}/${doc.slug}`} className="dp-project-card">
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

function BadgeList({ accent = false, badges }: { accent?: boolean; badges?: SectionModelDoc['meta']['badges'] }): ReactElement | null {
  if (!badges || badges.length === 0) return null

  return (
    <span className="dp-doc-card-badges">
      {badges.map((badge, index) => (
        <span className={`dp-badge${accent ? ' dp-badge--accent' : ''}`} key={`${getLocalizedText(badge)}-${index}`}>
          {getLocalizedText(badge)}
        </span>
      ))}
    </span>
  )
}

function getSectionSubtitle(section: string): string {
  if (section === 'blog') return t('blog.subtitle')
  if (section === 'wiki') return t('wiki.subtitle')
  if (section === 'lab') return t('lab.subtitle')
  if (section === 'projects') return t('projects.subtitle')
  return sectionDesc(section)
}

function getUnitForSection(section: string, count: number): string {
  if (section === 'blog') return unitLabel('post', count)
  if (section === 'wiki') return unitLabel('entry', count)
  if (section === 'lab' || section === 'projects') return unitLabel('project', count)
  return unitLabel('document', count)
}

import { type KeyboardEvent, type ReactElement } from 'react'
import { t, sectionDesc, sectionLabel, unitLabel } from '../../i18n.ts'
import { sectionIconFA } from '../../presentation.ts'
import { buildDocsPath, buildDocsSectionHref } from '../../routing.ts'
import { buildSearchHref } from '../../search.ts'

export function SectionHeader({ section, subtitle }: { section: string; subtitle: string }): ReactElement {
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key !== 'Enter') return
    const query = event.currentTarget.value.trim()
    if (query) window.location.href = buildSearchHref({ query, section }).replace(/\+/g, '%20')
  }

  return (
    <div className="dp-hero-banner">
      <div className="dp-hero-banner-inner">
        <div className="dp-section-back-nav">
          <a href={buildDocsPath()} className="doc-back-btn"><i className="fa-solid fa-house" /> <span>{t('nav.home')}</span></a>
          <i className="fa-solid fa-chevron-right doc-back-arrow" />
          <a href={buildDocsSectionHref(section)} className="doc-back-btn is-current"><i className={sectionIconFA(section)} /> <span>{sectionLabel(section)}</span></a>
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

export function SectionFooter({ section }: { section: string }): ReactElement {
  return <footer className="dp-footer-note"><p><a href={buildDocsPath()}><i className="fa-solid fa-house" /> {t('nav.home')}</a> · {sectionLabel(section)}</p></footer>
}

export function EmptyState({ section }: { section: string }): ReactElement {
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

export function getSectionSubtitle(section: string): string {
  if (section === 'blog') return t('blog.subtitle')
  if (section === 'wiki') return t('wiki.subtitle')
  if (section === 'lab') return t('lab.subtitle')
  if (section === 'projects') return t('projects.subtitle')
  return sectionDesc(section)
}

export function getUnitForSection(section: string, count: number): string {
  if (section === 'blog') return unitLabel('post', count)
  if (section === 'wiki') return unitLabel('entry', count)
  if (section === 'lab' || section === 'projects') return unitLabel('project', count)
  return unitLabel('document', count)
}

import { type KeyboardEvent, type ReactElement } from 'react'
import { t, sectionDesc, sectionLabel, unitLabel } from '../i18n.ts'
import { getRecentDocHref, buildHomeSectionSummaries, type SectionModelDoc } from '../sectionModels.ts'
import { getLocalizedText, sectionIconFA } from '../presentation.ts'
import { buildDocsSectionHref } from '../routing.ts'
import { buildSearchHref } from '../search.ts'

export interface HomePageProps {
  publicDocs: SectionModelDoc[]
  sections: readonly string[]
}

export function HomePage({ publicDocs, sections }: HomePageProps): ReactElement {
  const sectionSummaries = buildHomeSectionSummaries(publicDocs, sections)
  const totalDocs = publicDocs.length
  const recentDocs = publicDocs.slice(0, 6)
  const activeSectionCount = sectionSummaries.filter(section => section.count > 0).length

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key !== 'Enter') return
    const query = event.currentTarget.value.trim()
    if (query) window.location.href = buildSearchHref({ query, section: '' }).replace(/\+/g, '%20')
  }

  return (
    <div className="doc-portal">
      <section className="dp-hero-banner">
        <div className="dp-hero">
          <div className="dp-hero-inner">
            <h1 className="dp-hero-title">{t('home.title')}</h1>
            <p className="dp-hero-sub">{t('home.subtitle')}</p>
            <div className="dp-hero-search" id="dp-search-wrap">
              <i className="fa-solid fa-magnifying-glass" />
              <input
                className="dp-search-input"
                id="dp-search"
                type="text"
                placeholder={t('home.search')}
                onKeyDown={handleSearchKeyDown}
              />
              <span className="dp-search-hint">Press <kbd>Enter</kbd> to search</span>
            </div>
          </div>
        </div>
      </section>

      <div className="dp-content-shell">
        <section className="dp-section">
          <div className="dp-section-header">
            <h2>{t('home.sections')}</h2>
            <span className="dp-section-count">
              {totalDocs} {unitLabel('document', totalDocs)} {t('home.docsAcross')} {activeSectionCount} {t('home.docsAcrossSuffix')}
            </span>
          </div>
          <div className="dp-portal-grid">
            {sectionSummaries.map(section => (
              <a
                className={`dp-portal-card${section.count === 0 ? ' dp-portal-card--empty' : ''}`}
                href={buildDocsSectionHref(section.id)}
                key={section.id}
              >
                <div className="dp-portal-card-icon"><i className={sectionIconFA(section.id)} /></div>
                <div className="dp-portal-card-body">
                  <div className="dp-portal-card-title">{sectionLabel(section.id)}</div>
                  <div className="dp-portal-card-desc">{sectionDesc(section.id)}</div>
                  <div className="dp-portal-card-meta">
                    <span>{section.count} {unitLabel('doc', section.count)}</span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        </section>

        {recentDocs.length > 0 ? (
          <section className="dp-section">
            <div className="dp-section-header">
              <h2>{t('home.recent')}</h2>
            </div>
            <div className="dp-recent-grid">
              {recentDocs.map(doc => (
                <a href={getRecentDocHref(doc)} className="dp-recent-card" key={`${doc.section}-${doc.slug}`}>
                  <span className="dp-recent-section">
                    <i className={sectionIconFA(doc.section)} /> {sectionLabel(doc.section)}
                  </span>
                  <span className="dp-recent-title">{getLocalizedText(doc.meta.title, doc.slug)}</span>
                  <span className="dp-recent-date">{doc.meta.date || new Date(doc.updatedAt).toLocaleDateString()}</span>
                </a>
              ))}
            </div>
          </section>
        ) : null}

        {totalDocs === 0 ? (
          <section className="dp-section">
            <div className="dp-empty">
              <i className="fa-solid fa-seedling" />
              <h3>{t('home.emptyTitle')}</h3>
              <p>{t('home.emptyDesc')}</p>
            </div>
          </section>
        ) : null}

        <footer className="dp-footer-note">
          <p dangerouslySetInnerHTML={{ __html: t('home.footer') }} />
        </footer>
      </div>
    </div>
  )
}

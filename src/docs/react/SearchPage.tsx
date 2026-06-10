import { type KeyboardEvent, type ReactElement } from 'react'
import { t, sectionLabel } from '../i18n.ts'
import { buildSearchHref, getSearchSectionCounts, searchDocs } from '../search.ts'
import type { SectionModelDoc } from '../sectionModels.ts'
import { getLocalizedText, sectionIconFA } from '../presentation.ts'
import { buildDocsDocumentHref, buildDocsPath } from '../routing.ts'

export interface SearchPageProps {
  publicDocs: SectionModelDoc[]
  query: string
  filterSection: string
  sections: readonly string[]
}

export function SearchPage({ publicDocs, query, filterSection, sections }: SearchPageProps): ReactElement {
  const results = query ? searchDocs(publicDocs, query, filterSection) : []
  const sectionCounts = getSearchSectionCounts(publicDocs, query, sections)
  const totalAll = results.length
  const allCount = searchDocs(publicDocs, query, '').length

  function getInputValue(): string {
    return document.querySelector<HTMLInputElement>('#dp-search-input-lg')?.value.trim() || ''
  }

  function handleFilterClick(section: string): void {
    window.location.href = buildSearchHref({ query: getInputValue(), section })
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key !== 'Enter') return
    window.location.href = buildSearchHref({ query: event.currentTarget.value.trim(), section: filterSection })
  }

  function handleClearClick(): void {
    window.location.href = buildSearchHref({ query: '', section: filterSection })
  }

  return (
    <div className="doc-portal">
      <div className="dp-hero-banner">
        <div className="dp-hero-banner-inner" style={{ maxWidth: 900 }}>
          <div className="dp-section-back-nav">
            <a href={buildDocsPath()} className="doc-back-btn"><i className="fa-solid fa-house" /> <span>{t('nav.home')}</span></a>
          </div>
          <div className="dp-search-hero">
            <div className="dp-search-bar-lg" id="dp-search-bar-lg">
              <i className="fa-solid fa-magnifying-glass" />
              <input
                className="dp-search-input-lg"
                id="dp-search-input-lg"
                type="text"
                defaultValue={query}
                placeholder={t('search.placeholder')}
                onKeyDown={handleSearchKeyDown}
              />
              {query ? (
                <button className="dp-search-clear" id="dp-search-clear" type="button" onClick={handleClearClick}>
                  <i className="fa-solid fa-xmark" />
                </button>
              ) : null}
            </div>
          </div>
          <div className="dp-search-filters" id="dp-search-filters">
            <button
              className={`dp-filter-chip${!filterSection ? ' is-active' : ''}`}
              data-section=""
              type="button"
              onClick={() => handleFilterClick('')}
            >
              {t('search.all')}<span className="dp-filter-count">{allCount}</span>
            </button>
            {sectionCounts.map(section => (
              <button
                className={`dp-filter-chip${filterSection === section.id ? ' is-active' : ''}`}
                data-section={section.id}
                key={section.id}
                type="button"
                onClick={() => handleFilterClick(section.id)}
              >
                <i className={sectionIconFA(section.id)} /> {sectionLabel(section.id)}<span className="dp-filter-count">{section.count}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="dp-content-shell" style={{ maxWidth: 900 }}>
        {query ? (
          <>
            <div className="dp-search-stats">
              {totalAll} {totalAll !== 1 ? t('search.resultsFor') : t('search.resultFor')} <strong>&quot;{query}&quot;</strong>
              {filterSection ? <> {t('search.in')} {sectionLabel(filterSection)}</> : null}
            </div>
            {totalAll > 0 ? (
              <div className="dp-search-results">
                {results.map(doc => (
                  <a href={buildDocsDocumentHref(doc.section, doc.slug)} className="dp-search-result-card" key={`${doc.section}-${doc.slug}`}>
                    <div className="dp-sr-header">
                      <span className="dp-sr-section"><i className={sectionIconFA(doc.section)} /> {sectionLabel(doc.section)}</span>
                      <span className="dp-sr-path">{buildDocsDocumentHref(doc.section, doc.slug)}</span>
                    </div>
                    <h3 className="dp-sr-title">{getLocalizedText(doc.meta.title, doc.slug)}</h3>
                    <p className="dp-sr-snippet">{getLocalizedText(doc.meta.summary, 'No description')}</p>
                    <div className="dp-sr-footer">
                      {doc.meta.date ? <span><i className="fa-regular fa-calendar" /> {doc.meta.date}</span> : null}
                      {(doc.meta.badges || []).length > 0 ? (
                        <span className="dp-doc-card-badges">
                          {(doc.meta.badges || []).map((badge, index) => (
                            <span className="dp-badge" key={`${getLocalizedText(badge)}-${index}`}>{getLocalizedText(badge)}</span>
                          ))}
                        </span>
                      ) : null}
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="dp-empty">
                <i className="fa-solid fa-magnifying-glass" />
                <h3>{t('search.noResults')}</h3>
                <p>{t('search.noResultsDesc')}</p>
              </div>
            )}
          </>
        ) : (
          <div className="dp-empty">
            <i className="fa-solid fa-magnifying-glass" />
            <h3>{t('search.noQuery')}</h3>
            <p>{t('search.noQueryDesc')}</p>
          </div>
        )}
        <footer className="dp-footer-note">
          <p><a href={buildDocsPath()}><i className="fa-solid fa-house" /> {t('nav.home')}</a> · Search</p>
        </footer>
      </div>
    </div>
  )
}

/**
 * docs.menggekkd.me — Knowledge Base SPA
 * ─────────────────────────────────────────────────────────────────────────────
 * Section-aware routing: /docs/slug, /blog/slug, /slug (backward compat)
 * Visibility: public (all), unlisted (link only), private (auth cookie)
 */
import '../style.css'
import '../styles/document.css'

import { createElement } from 'react'
import { initDocumentPage } from '../components/DocumentPage.ts'
import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { mountReactRoot } from '../shared/react/mountReactRoot.tsx'
import { fetchDocFolders, fetchPublicDocument, getPublicDocument, getPublicDocuments, initPublicContent, publicDocumentToIDocumentData } from '../shared/content/publicContent.ts'
import { getLang, setLang } from '../data/i18n.ts'
import { t } from './i18n.ts'
import { KNOWN_SECTIONS, parseDocsRoute } from './routing.ts'
import { HomePage } from './react/HomePage.tsx'
import { SearchPage } from './react/SearchPage.tsx'
import { SectionPage } from './react/SectionPage.tsx'

const MAIN_SITE = 'https://menggekkd.me'

function fixNavLinks(): void {
  for (const sel of ['#site-header a[href^="/"]', '.site-footer a[href^="/"]', '.nav-overlay a[href^="/"]']) {
    document.querySelectorAll(sel).forEach(a => {
      const href = a.getAttribute('href')
      if (href && href.startsWith('/') && !href.startsWith('//')) {
        a.setAttribute('href', MAIN_SITE + href)
        a.removeAttribute('target')
      }
    })
  }
}

async function init(): Promise<void> {
  const app = document.getElementById('app')!
  await initPublicContent()

  const route = parseDocsRoute(window.location.pathname)
  const section = route.section
  const slug = route.slug

  // Mount header/footer once
  let headerFooterMounted = false

  /** Core render logic — called initially and on language change */
  async function renderContent(): Promise<void> {
    // ── Homepage ────────────────────────────────────────────────────────
    if (!slug && !section) {
      if (!headerFooterMounted) { mountHeader(); mountFooter(); headerFooterMounted = true }
      setTimeout(fixNavLinks, 0)
      const publicDocs = getPublicDocuments().filter(d => d.visibility === 'public')
      mountReactRoot(app, createElement(HomePage, {
        publicDocs,
        sections: KNOWN_SECTIONS,
      }))
      return
    }

    // ── Search page ───────────────────────────────────────────────────────
    if (route.kind === 'search') {
      mountHeader()
      mountFooter()
      setTimeout(fixNavLinks, 0)

      const params = new URLSearchParams(window.location.search)
      const query = params.get('q') || ''
      const filterSection = params.get('section') || ''

      const publicDocs = getPublicDocuments().filter(d => d.visibility === 'public')

      mountReactRoot(app, createElement(SearchPage, {
        publicDocs,
        query,
        filterSection,
        sections: KNOWN_SECTIONS,
      }))
      return
    }

    // ── Section listing ───────────────────────────────────────────────────
    if (route.kind === 'section') {
      if (!headerFooterMounted) { mountHeader(); mountFooter(); headerFooterMounted = true }
      setTimeout(fixNavLinks, 0)

      const docs = getPublicDocuments().filter(d => d.visibility === 'public' && d.section === section)
      const folders = await fetchDocFolders(section)

      mountReactRoot(app, createElement(SectionPage, {
        section,
        docs,
        folders,
      }))
      return
    }
  } // end renderContent

  // ── Document page ─────────────────────────────────────────────────────
  const isDocPage = route.kind === 'document'

  // Only call renderContent for listing/search pages, not document pages
  if (!isDocPage) {
    await renderContent()

    // Re-render on language change for listing/search pages
    window.addEventListener('language-changed', async () => {
      await renderContent()
    })
    return
  }

  let doc = getPublicDocument(slug)
  if (!doc && section) {
    doc = getPublicDocuments().find(d => d.section === section && d.slug === slug)
  }
  if (!doc) {
    doc = await fetchPublicDocument(slug) || undefined
  }
  if (!doc) {
    app.innerHTML = `<div class="docs-state"><i class="fa-solid fa-file-circle-xmark"></i><h2>Not found</h2><p>"${slug}" ${t('error.notFound')}</p><a href="https://menggekkd.me" style="color:var(--color-accent)">${t('error.back')}</a></div>`
    return
  }

  function renderWithLang(lang: 'en' | 'zh'): void {
    const data = publicDocumentToIDocumentData(doc!, lang)
    if (data.seo) data.seo.canonicalPath = `https://docs.menggekkd.me/${slug}`
    initDocumentPage(data, { section: section || doc?.section || '' })
    setTimeout(fixNavLinks, 0)
  }

  renderWithLang(getLang())

  window.addEventListener('language-changed', ((e: CustomEvent) => {
    const lang = e.detail?.lang as 'en' | 'zh'
    if (lang) { setLang(lang); renderWithLang(lang) }
  }) as EventListener)
}

init()

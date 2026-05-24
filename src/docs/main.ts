/**
 * docs.menggekkd.me — Document Viewer
 * ─────────────────────────────────────────────────────────────────────────────
 * Uses the same document rendering pipeline as the main site (initDocumentPage).
 * Slug is extracted from the URL pathname (e.g., /my-doc).
 */
import '../style.css'
import '../styles/document.css'

import { initDocumentPage } from '../components/DocumentPage.ts'
import { getAdminDocument, adminDocToIDocumentData, initDataBridge } from '../admin/data/bridge.ts'
import { getLang, setLang } from '../data/i18n.ts'

const MAIN_SITE = 'https://menggekkd.me'

// NOTE: Do NOT use setupExternalLinkInterceptor on the docs site.
// It would intercept main-site nav links and redirect to /redirect.html
// which doesn't exist on this subdomain. Instead, fixNavLinks() directly
// rewrites relative URLs to absolute main-site URLs.

/** Rewrite relative nav links in header/footer/nav-overlay to point to main site */
function fixNavLinks(): void {
  // Targets: header nav, footer links, navigation overlay
  const selectors = [
    '#site-header a[href^="/"]',
    '.site-footer a[href^="/"]',
    '.nav-overlay a[href^="/"]',
  ]
  for (const sel of selectors) {
    document.querySelectorAll(sel).forEach(a => {
      const href = a.getAttribute('href')
      if (href && href.startsWith('/') && !href.startsWith('//')) {
        a.setAttribute('href', MAIN_SITE + href)
        // Open in same tab (not a new window)
        a.removeAttribute('target')
      }
    })
  }
  // Also fix header avatar/home link (may use relative path)
  const homeLink = document.querySelector('#site-header a[href="/"]') as HTMLAnchorElement | null
  if (homeLink) homeLink.href = MAIN_SITE + '/'
}

async function init(): Promise<void> {
  const app = document.getElementById('app')!
  await initDataBridge()

  const path = window.location.pathname.replace(/\/$/, '')
  const slug = path.split('/').pop() || ''

  if (!slug) {
    app.innerHTML = `<div class="docs-state"><i class="fa-solid fa-file-circle-question"></i><h2>No document specified</h2><p>Visit <code>docs.menggekkd.me/your-slug</code></p></div>`
    return
  }

  const doc = getAdminDocument(slug)
  if (!doc) {
    app.innerHTML = `<div class="docs-state"><i class="fa-solid fa-file-circle-xmark"></i><h2>Not found</h2><p>"${slug}" does not exist.</p><a href="https://menggekkd.me" style="color:var(--color-accent)">← Back to menggekkd.me</a></div>`
    return
  }

  function renderWithLang(lang: 'en' | 'zh'): void {
    const data = adminDocToIDocumentData(doc!, lang)
    // Override canonical path to docs subdomain
    if (data.seo) {
      data.seo.canonicalPath = `https://docs.menggekkd.me/${slug}`
    }
    initDocumentPage(data)
    // Rewrite nav links to main site (docs subdomain doesn't host other pages)
    setTimeout(fixNavLinks, 0)
  }

  renderWithLang(getLang())

  // Listen for language changes
  window.addEventListener('language-changed', ((e: CustomEvent) => {
    const lang = e.detail?.lang as 'en' | 'zh'
    if (lang) {
      setLang(lang)
      renderWithLang(lang)
    }
  }) as EventListener)
}

init()

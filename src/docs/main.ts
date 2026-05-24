/**
 * docs.menggekkd.me — Document Viewer
 * ─────────────────────────────────────────────────────────────────────────────
 * Uses the same document rendering pipeline as the main site (initDocumentPage).
 * Slug is extracted from the URL pathname (e.g., /my-doc).
 */
import '../style.css'
import '../styles/document.css'

import { initDocumentPage } from '../components/DocumentPage.ts'
import { getAdminDocument, getAdminDocuments, adminDocToIDocumentData, initDataBridge } from '../admin/data/bridge.ts'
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
    // Docs homepage: show public documents list
    const publicDocs = getAdminDocuments().filter(d => d.visibility === 'public')
    if (publicDocs.length === 0) {
      app.innerHTML = `<div class="docs-state"><i class="fa-solid fa-book-open"></i><h2>No public documents yet</h2><p>Documents set to "Public" visibility will appear here.</p></div>`
    } else {
      app.innerHTML = `
        <div class="doc-page">
          <div class="doc-shell">
            <div class="doc-meta-section">
              <h1 class="doc-title">Documents</h1>
            </div>
            <div class="doc-section-divider" aria-hidden="true"></div>
            <div class="doc-content-row">
              <main class="doc-main">
                <div class="markdown-body">
                  <ul style="list-style:none;padding:0;display:flex;flex-direction:column;gap:8px">
                    ${publicDocs.map(d => `
                      <li>
                        <a href="/${d.slug}" style="font-size:1.1rem;font-weight:600;color:var(--color-accent);text-decoration:none">
                          ${escHtml(typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || d.slug))}
                        </a>
                        ${d.meta.summary ? `<p style="margin:4px 0 0;font-size:0.84rem;color:var(--color-text-secondary)">${escHtml(typeof d.meta.summary === 'string' ? d.meta.summary : (d.meta.summary?.en || ''))}</p>` : ''}
                      </li>
                    `).join('')}
                  </ul>
                </div>
              </main>
            </div>
          </div>
        </div>`
    }
    return
  }

  const doc = getAdminDocument(slug)
  if (!doc) {
    app.innerHTML = `<div class="docs-state"><i class="fa-solid fa-file-circle-xmark"></i><h2>Not found</h2><p>"${slug}" does not exist.</p><a href="https://menggekkd.me" style="color:var(--color-accent)">← Back to menggekkd.me</a></div>`
    return
  }

  // Check visibility (cookie-based: works across subdomains)
  if (doc.visibility === 'private') {
    const hasAuth = document.cookie.split(';').some(c => c.trim().startsWith('admin_auth='))
    if (!hasAuth) {
      app.innerHTML = `<div class="docs-state"><i class="fa-solid fa-lock"></i><h2>Access Denied</h2><p>This document is private. <a href="https://admin.menggekkd.me" style="color:var(--color-accent)">Log in</a> to view it.</p><a href="https://menggekkd.me" style="color:var(--color-accent)">← Back to menggekkd.me</a></div>`
      return
    }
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

function escHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

init()

/**
 * docs.menggekkd.me — Document Viewer
 * ─────────────────────────────────────────────────────────────────────────────
 * Uses the same document rendering pipeline as the main site (initDocumentPage).
 * Slug is extracted from the URL pathname (e.g., /my-doc).
 */
import '../styles/variables.css'
import '../styles/reset.css'
import '../styles/typography.css'
import '../styles/document.css'

import { initDocumentPage } from '../components/DocumentPage.ts'
import { getAdminDocument, adminDocToIDocumentData, initDataBridge } from '../admin/data/bridge.ts'
import { getLang, setLang } from '../data/i18n.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'

setupExternalLinkInterceptor()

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

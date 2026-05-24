/**
 * docs.menggekkd.me — Knowledge Base SPA
 * ─────────────────────────────────────────────────────────────────────────────
 * Section-aware routing: /docs/slug, /blog/slug, /slug (backward compat)
 * Visibility: public (all), unlisted (link only), private (auth cookie)
 */
import '../style.css'
import '../styles/document.css'

import { initDocumentPage } from '../components/DocumentPage.ts'
import { getAdminDocument, getAdminDocuments, adminDocToIDocumentData, initDataBridge } from '../admin/data/bridge.ts'
import { getLang, setLang } from '../data/i18n.ts'

const MAIN_SITE = 'https://menggekkd.me'

const KNOWN_SECTIONS = ['docs', 'blog', 'wiki', 'lab', 'projects'] as const

function sectionIcon(s: string): string {
  const icons: Record<string, string> = { docs: 'fa-solid fa-file-lines', blog: 'fa-solid fa-pen-to-square', wiki: 'fa-solid fa-book', lab: 'fa-solid fa-flask', projects: 'fa-solid fa-cubes' }
  return `<i class="${icons[s] || 'fa-solid fa-file-lines'}"></i>`
}
function sectionLabel(s: string): string {
  const labels: Record<string, string> = { docs: 'Docs', blog: 'Blog', wiki: 'Wiki', lab: 'Lab', projects: 'Projects' }
  return labels[s] || s
}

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
  await initDataBridge()

  const path = window.location.pathname.replace(/\/$/, '') || '/'
  const segments = path.split('/').filter(Boolean)

  let section = ''
  let slug = ''

  if (segments.length === 0) {
    // Homepage
  } else if (segments.length === 1 && (KNOWN_SECTIONS as readonly string[]).includes(segments[0])) {
    section = segments[0]
  } else if (segments.length === 1) {
    slug = segments[0]
  } else {
    section = segments[0]
    slug = segments.slice(1).join('/')
  }

  // ── Homepage ──────────────────────────────────────────────────────────
  if (!slug && !section) {
    const publicDocs = getAdminDocuments().filter(d => d.visibility === 'public')
    const sections = (KNOWN_SECTIONS as readonly string[]).map(s => ({
      id: s,
      count: publicDocs.filter(d => d.section === s).length,
    })).filter(s => s.count > 0)
    const recentDocs = publicDocs.slice(0, 5)

    app.innerHTML = `<div class="doc-page"><div class="doc-shell">
      <div class="doc-meta-section">
        <h1 class="doc-title">Knowledge Base</h1>
        <p class="doc-summary">Personal knowledge platform — documentation, blog, wiki, experiments.</p>
      </div>
      <div class="doc-section-divider" aria-hidden="true"></div>
      <div class="doc-content-row"><main class="doc-main"><div class="markdown-body">
        ${sections.length > 0 ? `<h2>Sections</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px;margin-bottom:24px">
            ${sections.map(s => `<a href="/${s.id}" style="display:block;padding:16px;background:var(--glass-bg);border-radius:var(--radius-md);text-decoration:none;color:var(--color-text-primary)">
              <div style="font-size:1.5rem;margin-bottom:4px">${sectionIcon(s.id)}</div>
              <div style="font-weight:600;font-size:0.95rem">${sectionLabel(s.id)}</div>
              <div style="font-size:0.78rem;color:var(--color-text-disabled)">${s.count} doc${s.count !== 1 ? 's' : ''}</div>
            </a>`).join('')}
          </div>` : ''}
        ${recentDocs.length > 0 ? `<h2>Recent</h2>
          <ul style="list-style:none;padding:0;display:flex;flex-direction:column;gap:6px">
            ${recentDocs.map(d => `<li><a href="/${d.section !== 'docs' ? d.section + '/' : ''}${d.slug}" style="color:var(--color-accent);text-decoration:none;font-weight:500">
              ${sectionIcon(d.section)} ${escHtml(typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || d.slug))}
            </a></li>`).join('')}
          </ul>` : (sections.length === 0 ? `<p style="color:var(--color-text-disabled)">No public content yet. Create documents in the <a href="https://admin.menggekkd.me" style="color:var(--color-accent)">Admin Panel</a>.</p>` : '')}
      </div></main></div>
    </div></div>`
    return
  }

  // ── Section listing ───────────────────────────────────────────────────
  if (!slug && section) {
    const docs = getAdminDocuments().filter(d => d.visibility === 'public' && d.section === section)
    app.innerHTML = `<div class="doc-page"><div class="doc-shell">
      <div class="doc-meta-section">
        <h1 class="doc-title">${sectionIcon(section)} ${sectionLabel(section)}</h1>
      </div>
      <div class="doc-section-divider" aria-hidden="true"></div>
      <div class="doc-content-row"><main class="doc-main"><div class="markdown-body">
        ${docs.length > 0 ? `<ul style="list-style:none;padding:0;display:flex;flex-direction:column;gap:8px">
          ${docs.map(d => `<li><a href="/${section}/${d.slug}" style="font-size:1.05rem;font-weight:600;color:var(--color-accent);text-decoration:none">
            ${escHtml(typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || d.slug))}
          </a>${d.meta.date ? `<span style="font-size:0.78rem;color:var(--color-text-disabled);margin-left:8px">${d.meta.date}</span>` : ''}</li>`).join('')}
        </ul>` : `<p style="color:var(--color-text-disabled)"><a href="/" style="color:var(--color-accent)">← Back to home</a></p>`}
      </div></main></div>
    </div></div>`
    return
  }

  // ── Document page ─────────────────────────────────────────────────────
  let doc = getAdminDocument(slug)
  if (!doc && section) {
    doc = getAdminDocuments().find(d => d.section === section && d.slug === slug)
  }
  if (!doc) {
    app.innerHTML = `<div class="docs-state"><i class="fa-solid fa-file-circle-xmark"></i><h2>Not found</h2><p>"${slug}" does not exist.</p><a href="https://menggekkd.me" style="color:var(--color-accent)">← Back to menggekkd.me</a></div>`
    return
  }

  if (doc.visibility === 'private') {
    const hasAuth = document.cookie.split(';').some(c => c.trim().startsWith('admin_auth='))
    if (!hasAuth) {
      app.innerHTML = `<div class="docs-state"><i class="fa-solid fa-lock"></i><h2>Access Denied</h2><p>This document is private. <a href="https://admin.menggekkd.me" style="color:var(--color-accent)">Log in</a> to view it.</p><a href="https://menggekkd.me" style="color:var(--color-accent)">← Back to menggekkd.me</a></div>`
      return
    }
  }

  function renderWithLang(lang: 'en' | 'zh'): void {
    const data = adminDocToIDocumentData(doc!, lang)
    if (data.seo) data.seo.canonicalPath = `https://docs.menggekkd.me/${slug}`
    initDocumentPage(data)
    setTimeout(fixNavLinks, 0)
  }

  renderWithLang(getLang())

  window.addEventListener('language-changed', ((e: CustomEvent) => {
    const lang = e.detail?.lang as 'en' | 'zh'
    if (lang) { setLang(lang); renderWithLang(lang) }
  }) as EventListener)
}

function escHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

init()

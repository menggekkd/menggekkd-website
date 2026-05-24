/**
 * docs.menggekkd.me — Knowledge Base SPA
 * ─────────────────────────────────────────────────────────────────────────────
 * Section-aware routing: /docs/slug, /blog/slug, /slug (backward compat)
 * Visibility: public (all), unlisted (link only), private (auth cookie)
 */
import '../style.css'
import '../styles/document.css'

import { initDocumentPage } from '../components/DocumentPage.ts'
import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { getAdminDocument, getAdminDocuments, adminDocToIDocumentData, initDataBridge, fetchDocFolders, type DocFolder } from '../admin/data/bridge.ts'
import { getLang, setLang } from '../data/i18n.ts'

const MAIN_SITE = 'https://menggekkd.me'

const KNOWN_SECTIONS = ['docs', 'blog', 'wiki', 'lab', 'projects'] as const

function sectionIconFA(s: string): string {
  const icons: Record<string, string> = { docs: 'fa-solid fa-file-lines', blog: 'fa-solid fa-pen-to-square', wiki: 'fa-solid fa-book', lab: 'fa-solid fa-flask', projects: 'fa-solid fa-cubes' }
  return icons[s] || 'fa-solid fa-file-lines'
}
function sectionLabel(s: string): string {
  const labels: Record<string, string> = { docs: 'Docs', blog: 'Blog', wiki: 'Wiki', lab: 'Lab', projects: 'Projects' }
  return labels[s] || s
}
function sectionDesc(s: string): string {
  const descs: Record<string, string> = {
    docs: 'Technical documentation & guides',
    blog: 'Articles, devlog & thoughts',
    wiki: 'Lore, worldbuilding & references',
    lab: 'Experiments & playground',
    projects: 'Portfolio & project showcases',
  }
  return descs[s] || ''
}
function showToast(msg: string, _type: string): void {
  const el = document.createElement('div')
  el.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:var(--a-accent);color:#fff;padding:10px 20px;border-radius:8px;font-size:0.84rem;z-index:9999;animation:a-slide-up .3s ease'
  el.textContent = msg
  document.body.appendChild(el)
  setTimeout(() => { el.remove() }, 3000)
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
    mountHeader()
    mountFooter()
    setTimeout(fixNavLinks, 0)

    const publicDocs = getAdminDocuments().filter(d => d.visibility === 'public')
    const sections = (KNOWN_SECTIONS as readonly string[]).map(s => ({
      id: s,
      count: publicDocs.filter(d => d.section === s).length,
      docs: publicDocs.filter(d => d.section === s).slice(0, 3),
    }))

    const totalDocs = publicDocs.length
    const recentDocs = publicDocs.slice(0, 6)

    app.innerHTML = `
      <div class="doc-portal">
        <!-- Hero -->
        <section class="dp-hero">
          <div class="dp-hero-inner">
            <h1 class="dp-hero-title">Knowledge Base</h1>
            <p class="dp-hero-sub">Personal knowledge platform — docs, blog, wiki, lab, projects. A growing network of ideas.</p>
            <div class="dp-hero-search" id="dp-search-wrap">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input class="dp-search-input" id="dp-search" type="text" placeholder="Search across all sections..." />
              <span class="dp-search-hint">Press <kbd>Enter</kbd> to search</span>
            </div>
          </div>
        </section>

        <!-- Section portals -->
        <section class="dp-section">
          <div class="dp-section-header">
            <h2>Sections</h2>
            <span class="dp-section-count">${totalDocs} document${totalDocs !== 1 ? 's' : ''} across ${sections.filter(s => s.count > 0).length} sections</span>
          </div>
          <div class="dp-portal-grid">
            ${sections.map(s => `
              <a href="/${s.id}" class="dp-portal-card${s.count === 0 ? ' dp-portal-card--empty' : ''}">
                <div class="dp-portal-card-icon"><i class="${sectionIconFA(s.id)}"></i></div>
                <div class="dp-portal-card-body">
                  <div class="dp-portal-card-title">${sectionLabel(s.id)}</div>
                  <div class="dp-portal-card-desc">${sectionDesc(s.id)}</div>
                  <div class="dp-portal-card-meta">
                    <span>${s.count} doc${s.count !== 1 ? 's' : ''}</span>
                    <span class="dp-portal-card-arrow"><i class="fa-solid fa-arrow-right"></i></span>
                  </div>
                </div>
              </a>
            `).join('')}
          </div>
        </section>

        <!-- Recent updates -->
        ${recentDocs.length > 0 ? `
        <section class="dp-section">
          <div class="dp-section-header">
            <h2>Recent Updates</h2>
          </div>
          <div class="dp-recent-grid">
            ${recentDocs.map(d => `
              <a href="/${d.section !== 'docs' ? d.section + '/' : ''}${d.slug}" class="dp-recent-card">
                <span class="dp-recent-section"><i class="${sectionIconFA(d.section)}"></i> ${sectionLabel(d.section)}</span>
                <span class="dp-recent-title">${escHtml(typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || d.slug))}</span>
                <span class="dp-recent-date">${d.meta.date || new Date(d.updatedAt).toLocaleDateString()}</span>
              </a>
            `).join('')}
          </div>
        </section>
        ` : ''}

        ${totalDocs === 0 ? `
        <section class="dp-section">
          <div class="dp-empty">
            <i class="fa-solid fa-seedling"></i>
            <h3>A new knowledge space awaits</h3>
            <p>Documents published with <strong>Public</strong> visibility will appear here.<br>Create content in the <a href="https://admin.menggekkd.me" style="color:var(--color-accent)">Admin Panel</a>.</p>
          </div>
        </section>
        ` : ''}

        <!-- Footer note -->
        <footer class="dp-footer-note">
          <p>Powered by <a href="https://menggekkd.me">menggekkd.me</a> · Document Engine</p>
        </footer>
      </div>`

    // Search handler
    document.getElementById('dp-search')?.addEventListener('keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Enter') {
        const q = (e.target as HTMLInputElement).value.trim()
        if (q) {
          // Simple search: find matching documents
          const results = publicDocs.filter(d => {
            const title = typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || '')
            return title.toLowerCase().includes(q.toLowerCase()) || d.slug.toLowerCase().includes(q.toLowerCase())
          })
          if (results.length === 1) {
            const d = results[0]
            window.location.href = `/${d.section !== 'docs' ? d.section + '/' : ''}${d.slug}`
          } else if (results.length > 1) {
            // Show inline results
            app.innerHTML = `<div class="doc-page"><div class="doc-shell">
              <div class="doc-meta-section"><h1 class="doc-title">Search: ${escHtml(q)}</h1><p class="doc-summary">${results.length} result${results.length !== 1 ? 's' : ''}</p></div>
              <div class="doc-section-divider"></div>
              <div class="doc-content-row"><main class="doc-main"><div class="markdown-body">
                <ul style="list-style:none;padding:0;display:flex;flex-direction:column;gap:8px">
                  ${results.map(d => `<li><a href="/${d.section !== 'docs' ? d.section + '/' : ''}${d.slug}" style="color:var(--color-accent);text-decoration:none;font-weight:600">
                    <i class="${sectionIconFA(d.section)}"></i> ${escHtml(typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || d.slug))}
                  </a><span style="font-size:0.78rem;color:var(--color-text-disabled);margin-left:8px">${d.section}</span></li>`).join('')}
                </ul>
              </div></main></div>
            </div></div>`
          } else {
            showToast('No results found', 'info')
          }
        }
      }
    })

    return
  }

  // ── Section listing ───────────────────────────────────────────────────
  if (!slug && section) {
    mountHeader()
    mountFooter()
    setTimeout(fixNavLinks, 0)

    const docs = getAdminDocuments().filter(d => d.visibility === 'public' && d.section === section)
    const folders = await fetchDocFolders(section)
    const hasContent = docs.length > 0

    // Group documents by folder
    const uncategorized: typeof docs = []
    const groups: { folder: DocFolder; docs: typeof docs }[] = []
    for (const f of folders.filter(f => !f.parentId)) {  // root folders only
      groups.push({ folder: f, docs: [] })
    }
    for (const d of docs) {
      if (!d.folders || d.folders.length === 0) {
        uncategorized.push(d)
      } else {
        for (const fid of d.folders) {
          const g = groups.find(x => x.folder.id === fid)
          if (g) g.docs.push(d)
        }
      }
    }
    // Remove empty groups unless they have subfolders
    const activeGroups = groups.filter(g => g.docs.length > 0)

    app.innerHTML = `
      <div class="doc-portal">
        <!-- Section header -->
        <section class="dp-section">
          <a href="/" class="dp-back-link"><i class="fa-solid fa-arrow-left"></i> Back to Knowledge Base</a>
          <div class="dp-section-hero">
            <div class="dp-section-hero-icon"><i class="${sectionIconFA(section)}"></i></div>
            <div>
              <h1 class="dp-hero-title" style="text-align:left">${sectionLabel(section)}</h1>
              <p class="dp-hero-sub" style="text-align:left;margin-bottom:0">${sectionDesc(section)} · ${docs.length} document${docs.length !== 1 ? 's' : ''}${folders.length > 0 ? ` · ${activeGroups.length} categor${activeGroups.length !== 1 ? 'ies' : 'y'}` : ''}</p>
            </div>
          </div>
        </section>

        ${hasContent ? `
        <!-- Category groups -->
        ${activeGroups.map(g => `
        <section class="dp-section">
          <div class="dp-section-header">
            <h2><i class="fa-solid fa-folder-open" style="color:var(--color-accent);margin-right:6px"></i> ${escHtml(g.folder.name)}</h2>
            <span class="dp-section-count">${g.docs.length} document${g.docs.length !== 1 ? 's' : ''}</span>
          </div>
          <div class="dp-doc-list">
            ${g.docs.map(d => renderDocCard(d, section)).join('')}
          </div>
        </section>
        `).join('')}

        ${uncategorized.length > 0 ? `
        <section class="dp-section">
          <div class="dp-section-header">
            <h2>Uncategorized</h2>
            <span class="dp-section-count">${uncategorized.length} document${uncategorized.length !== 1 ? 's' : ''}</span>
          </div>
          <div class="dp-doc-list">
            ${uncategorized.map(d => renderDocCard(d, section)).join('')}
          </div>
        </section>
        ` : ''}
        ` : `
        <!-- Empty section -->
        <section class="dp-section">
          <div class="dp-empty">
            <i class="${sectionIconFA(section)}"></i>
            <h3>Nothing here yet</h3>
            <p>Documents in <strong>${sectionLabel(section)}</strong> with <strong>Public</strong> visibility will appear here.<br>Create content in the <a href="https://admin.menggekkd.me" style="color:var(--color-accent)">Admin Panel</a>.</p>
          </div>
        </section>
        `}

        <footer class="dp-footer-note">
          <p><a href="/"><i class="fa-solid fa-house"></i> Knowledge Base</a> · ${sectionLabel(section)}</p>
        </footer>
      </div>`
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

function renderDocCard(d: ReturnType<typeof getAdminDocument>, section: string): string {
  if (!d) return ''
  return `
    <a href="/${section}/${d.slug}" class="dp-doc-card">
      <div class="dp-doc-card-body">
        <h3 class="dp-doc-card-title">${escHtml(typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || d.slug))}</h3>
        ${d.meta.summary ? `<p class="dp-doc-card-summary">${escHtml(typeof d.meta.summary === 'string' ? d.meta.summary : (d.meta.summary?.en || ''))}</p>` : ''}
        <div class="dp-doc-card-meta">
          ${d.meta.date ? `<span><i class="fa-regular fa-calendar"></i> ${d.meta.date}</span>` : ''}
          ${(d.meta.badges || []).length > 0 ? `<span class="dp-doc-card-badges">${(d.meta.badges as string[]).map((b: string) => `<span class="dp-badge">${escHtml(b)}</span>`).join('')}</span>` : ''}
          <span class="dp-doc-card-arrow"><i class="fa-solid fa-arrow-right"></i></span>
        </div>
      </div>
    </a>`
}

init()

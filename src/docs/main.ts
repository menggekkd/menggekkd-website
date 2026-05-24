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

// ══════════════════════════════════════════════════════════════════════════════
// Section Layouts — unified content engine, different views per section
// ══════════════════════════════════════════════════════════════════════════════

type SectionLayoutFn = (docs: ReturnType<typeof getAdminDocuments>, folders: DocFolder[], section: string) => string

function sectionHeader(section: string, subtitle: string): string {
  return `
    <div class="dp-hero-banner">
      <div class="dp-hero-banner-inner">
        <a href="/" class="dp-back-link"><i class="fa-solid fa-arrow-left"></i> Back to Knowledge Base</a>
        <div class="dp-section-hero">
          <div class="dp-section-hero-icon"><i class="${sectionIconFA(section)}"></i></div>
          <div class="dp-section-hero-text">
            <h1>${sectionLabel(section)}</h1>
            <p>${subtitle}</p>
          </div>
        </div>
      </div>
    </div>`
}

function sectionFooter(section: string): string {
  return `<footer class="dp-footer-note"><p><a href="/"><i class="fa-solid fa-house"></i> Knowledge Base</a> · ${sectionLabel(section)}</p></footer>`
}

function emptyState(section: string): string {
  return `
    <div class="dp-content-shell">
      <section class="dp-section">
        <div class="dp-empty">
          <i class="${sectionIconFA(section)}"></i>
          <h3>Nothing here yet</h3>
          <p>Documents in <strong>${sectionLabel(section)}</strong> with <strong>Public</strong> visibility will appear here.<br>Create content in the <a href="https://admin.menggekkd.me" style="color:var(--color-accent)">Admin Panel</a>.</p>
        </div>
      </section>
    </div>`
}

// ── Docs Layout: sidebar folder tree + multi-column card grid ─────────

function renderDocsLayout(docs: ReturnType<typeof getAdminDocuments>, folders: DocFolder[], section: string): string {
  if (docs.length === 0) return `<div class="doc-portal">${sectionHeader(section, sectionDesc(section) + ' · 0 documents')}${emptyState(section)}${sectionFooter(section)}</div>`

  // Build folder lookup
  const folderMap = new Map<string, DocFolder>()
  for (const f of folders) folderMap.set(f.id, f)
  const rootFolders = folders.filter(f => !f.parentId)

  // Assign each doc to its root folder
  const uncategorized: typeof docs = []
  const byFolder = new Map<string, typeof docs>()
  for (const f of rootFolders) byFolder.set(f.id, [])
  for (const d of docs) {
    if (!d.folders || d.folders.length === 0) { uncategorized.push(d); continue }
    let assigned = false
    for (const fid of d.folders) {
      const f = folderMap.get(fid)
      if (!f) continue
      const rootId = f.parentId || f.id
      if (byFolder.has(rootId)) { byFolder.get(rootId)!.push(d); assigned = true; break }
    }
    if (!assigned) uncategorized.push(d)
  }

  // Build sidebar folder tree HTML
  function renderFolderTree(folderList: DocFolder[], depth: number): string {
    return folderList.filter(f => !f.parentId || depth > 0 ? true : false).map(f => {
      const count = (byFolder.get(f.id) || []).length
      const children = folders.filter(cf => cf.parentId === f.id)
      return `
        <li class="dp-sidebar-folder${count > 0 ? ' has-docs' : ''}">
          <span class="dp-sidebar-folder-link" data-folder-id="${f.id}">
            <i class="fa-solid fa-folder${count > 0 ? '-open' : ''}" style="color:var(--color-accent);font-size:0.75rem"></i>
            <span>${escHtml(f.name)}</span>
            ${count > 0 ? `<span class="dp-sidebar-count">${count}</span>` : ''}
          </span>
          ${children.length > 0 ? `<ul class="dp-sidebar-sub">${renderFolderTree(children, depth + 1)}</ul>` : ''}
        </li>`
    }).join('')
  }

  return `<div class="doc-portal">
    ${sectionHeader(section, sectionDesc(section) + ` · ${docs.length} document${docs.length !== 1 ? 's' : ''}`)}
    <div class="dp-content-shell">
      <div class="dp-docs-layout">
        <!-- Sidebar: folder navigation -->
        <aside class="dp-docs-sidebar">
          <div class="dp-sidebar-header">
            <h3><i class="fa-solid fa-layer-group"></i> Folders</h3>
            <span class="dp-sidebar-header-count">${rootFolders.length}</span>
          </div>
          <ul class="dp-sidebar-tree">
            ${renderFolderTree(rootFolders, 0)}
            ${uncategorized.length > 0 ? `
            <li class="dp-sidebar-folder has-docs">
              <span class="dp-sidebar-folder-link" data-folder-id="__uncat__">
                <i class="fa-solid fa-ellipsis" style="color:var(--color-text-disabled);font-size:0.75rem"></i>
                <span>Uncategorized</span>
                <span class="dp-sidebar-count">${uncategorized.length}</span>
              </span>
            </li>` : ''}
          </ul>
          ${docs.length > 0 ? `
          <div class="dp-sidebar-all">
            <span class="dp-sidebar-folder-link is-active" data-folder-id="__all__">
              <i class="fa-solid fa-grid-2" style="font-size:0.75rem"></i>
              <span>All Documents</span>
              <span class="dp-sidebar-count">${docs.length}</span>
            </span>
          </div>` : ''}
        </aside>

        <!-- Main: document card grid -->
        <main class="dp-docs-main">
          <div class="dp-doc-list" id="dp-doc-grid">
            ${docs.map(d => renderDocCard(d, section, d.folders || [])).join('')}
          </div>
          ${docs.length === 0 ? emptyState(section) : ''}
        </main>
      </div>
      ${sectionFooter(section)}
    </div>
  </div>`
}

// ── Blog Layout: folder sidebar + Twitter cards + timeline ──────────────

function renderBlogLayout(docs: ReturnType<typeof getAdminDocuments>, folders: DocFolder[], section: string): string {
  if (docs.length === 0) return `<div class="doc-portal">${sectionHeader(section, 'Articles, devlog & thoughts · 0 posts')}${emptyState(section)}${sectionFooter(section)}</div>`

  // Sort by date descending
  const sorted = [...docs].sort((a, b) => (b.meta.date || b.updatedAt).localeCompare(a.meta.date || a.updatedAt))

  // Group by year
  const byYear = new Map<string, typeof docs>()
  const years: string[] = []
  for (const d of sorted) {
    const y = (d.meta.date || d.updatedAt).slice(0, 4)
    if (!byYear.has(y)) { byYear.set(y, []); years.push(y) }
    byYear.get(y)!.push(d)
  }

  // Build folder tree (same as Docs)
  const folderMap = new Map<string, DocFolder>()
  for (const f of folders) folderMap.set(f.id, f)
  const rootFolders = folders.filter(f => !f.parentId)
  const uncategorized: typeof docs = []
  const byFolder = new Map<string, typeof docs>()
  for (const f of rootFolders) byFolder.set(f.id, [])
  for (const d of sorted) {
    if (!d.folders || d.folders.length === 0) { uncategorized.push(d); continue }
    let assigned = false
    for (const fid of d.folders) {
      const f = folderMap.get(fid)
      if (!f) continue
      const rootId = f.parentId || f.id
      if (byFolder.has(rootId)) { byFolder.get(rootId)!.push(d); assigned = true; break }
    }
    if (!assigned) uncategorized.push(d)
  }

  function renderFolderTree(list: DocFolder[], depth: number): string {
    return list.map(f => {
      const count = (byFolder.get(f.id) || []).length
      const children = folders.filter(cf => cf.parentId === f.id)
      return `
        <li class="dp-sidebar-folder${count > 0 ? ' has-docs' : ''}">
          <span class="dp-sidebar-folder-link" data-folder-id="${f.id}">
            <i class="fa-solid fa-folder${count > 0 ? '-open' : ''}" style="color:var(--color-accent);font-size:0.7rem"></i>
            <span>${escHtml(f.name)}</span>
            ${count > 0 ? `<span class="dp-sidebar-count">${count}</span>` : ''}
          </span>
          ${children.length > 0 ? `<ul class="dp-sidebar-sub">${renderFolderTree(children, depth + 1)}</ul>` : ''}
        </li>`
    }).join('')
  }

  // Build timeline markers
  const timelineItems = years.map(y => `
    <a href="#blog-y-${y}" class="dp-timeline-item" data-year="${y}">
      <span class="dp-timeline-dot"></span>
      <span class="dp-timeline-label">${y}</span>
    </a>`).join('')

  return `<div class="doc-portal">
    ${sectionHeader(section, `Articles, devlog & thoughts · ${docs.length} post${docs.length !== 1 ? 's' : ''}`)}
    <div class="dp-content-shell">
      <div class="dp-blog-layout">
        <!-- Left: folder sidebar -->
        <aside class="dp-docs-sidebar">
          <div class="dp-sidebar-header">
            <h3><i class="fa-solid fa-layer-group"></i> Folders</h3>
            <span class="dp-sidebar-header-count">${rootFolders.length}</span>
          </div>
          <ul class="dp-sidebar-tree">
            ${renderFolderTree(rootFolders, 0)}
            ${uncategorized.length > 0 ? `
            <li class="dp-sidebar-folder has-docs">
              <span class="dp-sidebar-folder-link" data-folder-id="__uncat__">
                <i class="fa-solid fa-ellipsis" style="color:var(--color-text-disabled);font-size:0.7rem"></i>
                <span>Uncategorized</span>
                <span class="dp-sidebar-count">${uncategorized.length}</span>
              </span>
            </li>` : ''}
          </ul>
          ${docs.length > 0 ? `
          <div class="dp-sidebar-all">
            <span class="dp-sidebar-folder-link is-active" data-folder-id="__all__">
              <i class="fa-solid fa-grid-2" style="font-size:0.7rem"></i>
              <span>All Posts</span>
              <span class="dp-sidebar-count">${docs.length}</span>
            </span>
          </div>` : ''}
        </aside>

        <!-- Center: blog posts grouped by year -->
        <main class="dp-blog-main" id="dp-blog-main">
          ${years.map(y => `
          <section class="dp-blog-year" id="blog-y-${y}">
            <h2 class="dp-blog-year-title">${y}</h2>
            <div class="dp-blog-grid">
              ${byYear.get(y)!.map(d => `
              <a href="/${section}/${d.slug}" class="dp-blog-card"${d.folders ? ` data-folder-ids="${d.folders.join(',')}"` : ''}>
                <div class="dp-blog-card-thumb"><i class="fa-solid fa-newspaper"></i></div>
                <div class="dp-blog-card-body">
                  <div class="dp-blog-card-header">
                    <span><i class="fa-regular fa-calendar"></i> ${d.meta.date || new Date(d.updatedAt).toLocaleDateString()}</span>
                  </div>
                  <h3 class="dp-blog-card-title">${escHtml(typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || d.slug))}</h3>
                  ${d.meta.summary ? `<p class="dp-blog-card-summary">${escHtml(typeof d.meta.summary === 'string' ? d.meta.summary : (d.meta.summary?.en || ''))}</p>` : ''}
                  <div class="dp-blog-card-footer">
                    ${(d.meta.badges || []).length > 0 ? `<span class="dp-doc-card-badges">${(d.meta.badges as string[]).map(b => `<span class="dp-badge dp-badge--accent">${escHtml(b)}</span>`).join('')}</span>` : ''}
                  </div>
                </div>
              </a>`).join('')}
            </div>
          </section>`).join('')}
        </main>

        <!-- Right: timeline -->
        <nav class="dp-timeline" id="dp-timeline">
          <div class="dp-timeline-track">
            ${timelineItems}
          </div>
        </nav>
      </div>
      ${sectionFooter(section)}
    </div>
  </div>`
}

// ── Wiki Layout: 3-column category cards with bullet links ──────────────

function renderWikiLayout(docs: ReturnType<typeof getAdminDocuments>, folders: DocFolder[], section: string): string {
  if (docs.length === 0) return `<div class="doc-portal">${sectionHeader(section, 'Lore, worldbuilding & references · 0 entries')}${emptyState(section)}${sectionFooter(section)}</div>`

  // Group by root folders (categories)
  const byFolder = new Map<string, typeof docs>()
  const uncat: typeof docs = []
  for (const d of docs) {
    if (!d.folders || d.folders.length === 0) { uncat.push(d); continue }
    const root = d.folders.map(fid => folders.find(f => f.id === fid)).find(f => f && !f.parentId)
    const key = root?.name || 'Other'
    if (!byFolder.has(key)) byFolder.set(key, [])
    byFolder.get(key)!.push(d)
  }

  return `<div class="doc-portal">
    ${sectionHeader(section, `Lore, worldbuilding & references · ${docs.length} entr${docs.length !== 1 ? 'ies' : 'y'}`)}
    <div class="dp-content-shell">
      <section class="dp-section">
        <div class="dp-wiki-grid">
          ${[...byFolder.entries()].map(([cat, items]) => `
          <div class="dp-wiki-category">
            <div class="dp-wiki-cat-header">
              <i class="fa-solid fa-folder-open"></i>
              <h3 class="dp-wiki-cat-title">${escHtml(cat)}</h3>
              <span class="dp-wiki-cat-count">${items.length}</span>
            </div>
            <div class="dp-wiki-links">
              ${items.map(d => `
              <a href="/${section}/${d.slug}" class="dp-wiki-link">
                <span class="dp-wiki-link-bullet"></span>
                <span class="dp-wiki-link-title">${escHtml(typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || d.slug))}</span>
                ${d.meta.date ? `<span class="dp-wiki-link-date">${d.meta.date}</span>` : ''}
              </a>`).join('')}
            </div>
          </div>`).join('')}
          ${uncat.length > 0 ? `
          <div class="dp-wiki-category">
            <div class="dp-wiki-cat-header">
              <i class="fa-solid fa-ellipsis"></i>
              <h3 class="dp-wiki-cat-title">Uncategorized</h3>
              <span class="dp-wiki-cat-count">${uncat.length}</span>
            </div>
            <div class="dp-wiki-links">
              ${uncat.map(d => `
              <a href="/${section}/${d.slug}" class="dp-wiki-link">
                <span class="dp-wiki-link-bullet"></span>
                <span class="dp-wiki-link-title">${escHtml(typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || d.slug))}</span>
              </a>`).join('')}
            </div>
          </div>` : ''}
        </div>
      </section>
      ${sectionFooter(section)}
    </div>
  </div>`
}

// ── Lab Layout: 3-column experiment cards with status ───────────────────

function renderLabLayout(docs: ReturnType<typeof getAdminDocuments>, _folders: DocFolder[], section: string): string {
  if (docs.length === 0) return `<div class="doc-portal">${sectionHeader(section, 'Experiments & playground · 0 projects')}${emptyState(section)}${sectionFooter(section)}</div>`

  // Infer status from badges or meta
  function getStatus(d: ReturnType<typeof getAdminDocument>): { label: string; cls: string } {
    const badges = (d?.meta.badges || []) as string[]
    const lower = badges.map(b => b.toLowerCase())
    if (lower.some(b => b.includes('done') || b.includes('complete') || b.includes('completed')))
      return { label: 'Complete', cls: 'dp-lab-card-status--done' }
    if (lower.some(b => b.includes('wip') || b.includes('progress') || b.includes('active')))
      return { label: 'WIP', cls: 'dp-lab-card-status--wip' }
    // Check if has a custom status field in meta
    const status = (d?.meta as any)?.status as string | undefined
    if (status === 'done') return { label: 'Complete', cls: 'dp-lab-card-status--done' }
    if (status === 'wip') return { label: 'WIP', cls: 'dp-lab-card-status--wip' }
    return { label: '', cls: '' }
  }

  return `<div class="doc-portal">
    ${sectionHeader(section, `Experiments & playground · ${docs.length} project${docs.length !== 1 ? 's' : ''}`)}
    <div class="dp-content-shell">
      <section class="dp-section">
        <div class="dp-lab-grid">
          ${docs.map(d => {
            const st = getStatus(d)
            return `
          <a href="/${section}/${d.slug}" class="dp-lab-card">
            <div class="dp-lab-card-header">
              <div class="dp-lab-card-icon"><i class="fa-solid fa-flask"></i></div>
              ${st.label ? `<span class="dp-lab-card-status ${st.cls}">${st.label}</span>` : ''}
            </div>
            <div class="dp-lab-card-body">
              <h3 class="dp-lab-card-title">${escHtml(typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || d.slug))}</h3>
              ${d.meta.summary ? `<p class="dp-lab-card-desc">${escHtml(typeof d.meta.summary === 'string' ? d.meta.summary : (d.meta.summary?.en || ''))}</p>` : ''}
            </div>
            <div class="dp-lab-card-footer">
              ${(d.meta.badges || []).length > 0 ? `<span class="dp-doc-card-badges">${(d.meta.badges as string[]).map(b => `<span class="dp-badge">${escHtml(b)}</span>`).join('')}</span>` : '<span></span>'}
            </div>
          </a>`
          }).join('')}
        </div>
      </section>
      ${sectionFooter(section)}
    </div>
  </div>`
}

// ── Projects Layout: 2-column portfolio cards ───────────────────────────

function renderProjectsLayout(docs: ReturnType<typeof getAdminDocuments>, _folders: DocFolder[], section: string): string {
  if (docs.length === 0) return `<div class="doc-portal">${sectionHeader(section, 'Portfolio & project showcases · 0 projects')}${emptyState(section)}${sectionFooter(section)}</div>`

  // Sort by date descending
  const sorted = [...docs].sort((a, b) => (b.meta.date || b.updatedAt).localeCompare(a.meta.date || a.updatedAt))

  return `<div class="doc-portal">
    ${sectionHeader(section, `Portfolio & project showcases · ${docs.length} project${docs.length !== 1 ? 's' : ''}`)}
    <div class="dp-content-shell">
      <section class="dp-section">
        <div class="dp-projects-grid">
          ${sorted.map(d => `
          <a href="/${section}/${d.slug}" class="dp-project-card">
            <div class="dp-project-card-cover"><i class="${sectionIconFA(section)}" style="opacity:0.3"></i></div>
            <div class="dp-project-card-body">
              <h3 class="dp-project-card-title">${escHtml(typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || d.slug))}</h3>
              ${d.meta.summary ? `<p class="dp-project-card-desc">${escHtml(typeof d.meta.summary === 'string' ? d.meta.summary : (d.meta.summary?.en || ''))}</p>` : ''}
              <div class="dp-project-card-footer">
                <span>
                  ${d.meta.date ? `<i class="fa-regular fa-calendar"></i> ${d.meta.date}` : ''}
                </span>
                ${(d.meta.badges || []).length > 0 ? `<span class="dp-doc-card-badges">${(d.meta.badges as string[]).map(b => `<span class="dp-badge dp-badge--accent">${escHtml(b)}</span>`).join('')}</span>` : ''}
              </div>
            </div>
          </a>`).join('')}
        </div>
      </section>
      ${sectionFooter(section)}
    </div>
  </div>`
}

const sectionLayouts: Record<string, SectionLayoutFn> = {
  docs: renderDocsLayout,
  blog: renderBlogLayout,
  wiki: renderWikiLayout,
  lab: renderLabLayout,
  projects: renderProjectsLayout,
}

function initBlogTimeline(): void {
  const timeline = document.getElementById('dp-timeline')
  const main = document.getElementById('dp-blog-main')
  if (!timeline || !main) return

  const items = timeline.querySelectorAll<HTMLElement>('.dp-timeline-item')
  const sections = main.querySelectorAll<HTMLElement>('.dp-blog-year')

  // Click to scroll
  items.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault()
      const year = item.dataset.year
      const target = document.getElementById(`blog-y-${year}`)
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    })
  })

  // Scroll spy — update active dot
  function updateActive(): void {
    let activeYear = ''
    for (const sec of sections) {
      const rect = sec.getBoundingClientRect()
      if (rect.top <= window.innerHeight * 0.4) {
        activeYear = sec.id.replace('blog-y-', '')
      }
    }
    items.forEach(item => {
      item.classList.toggle('is-active', item.dataset.year === activeYear)
    })
  }

  window.addEventListener('scroll', updateActive, { passive: true })
  updateActive()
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
        <section class="dp-hero-banner">
          <div class="dp-hero">
            <div class="dp-hero-inner">
              <h1 class="dp-hero-title">Knowledge Base</h1>
              <p class="dp-hero-sub">Personal knowledge platform — docs, blog, wiki, lab, projects. A growing network of ideas.</p>
              <div class="dp-hero-search" id="dp-search-wrap">
                <i class="fa-solid fa-magnifying-glass"></i>
                <input class="dp-search-input" id="dp-search" type="text" placeholder="Search across all sections..." />
                <span class="dp-search-hint">Press <kbd>Enter</kbd> to search</span>
              </div>
            </div>
          </div>
        </section>

        <div class="dp-content-shell">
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
        </div>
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

    // Dispatch to section-specific layout
    const layoutFn = sectionLayouts[section] || renderDocsLayout
    app.innerHTML = layoutFn(docs, folders, section)

    // Init timeline for blog section
    if (section === 'blog') initBlogTimeline()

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

function renderDocCard(d: ReturnType<typeof getAdminDocument>, section: string, folderIds?: string[]): string {
  if (!d) return ''
  const fidAttr = folderIds && folderIds.length > 0 ? ` data-folder-ids="${folderIds.join(',')}"` : ''
  return `
    <a href="/${section}/${d.slug}" class="dp-doc-card"${fidAttr}>
      <div class="dp-doc-card-icon"><i class="fa-solid fa-file-lines"></i></div>
      <div class="dp-doc-card-body">
        <h3 class="dp-doc-card-title">${escHtml(typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || d.slug))}</h3>
        ${d.meta.summary ? `<p class="dp-doc-card-summary">${escHtml(typeof d.meta.summary === 'string' ? d.meta.summary : (d.meta.summary?.en || ''))}</p>` : ''}
      </div>
      <div class="dp-doc-card-footer">
        ${d.meta.date ? `<span><i class="fa-regular fa-calendar"></i> ${d.meta.date}</span>` : ''}
        ${(d.meta.badges || []).length > 0 ? `<span class="dp-doc-card-badges">${(d.meta.badges as string[]).map((b: string) => `<span class="dp-badge">${escHtml(b)}</span>`).join('')}</span>` : ''}

      </div>
    </a>`
}

init()

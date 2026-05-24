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
import { t, sectionLabel, sectionDesc, unitLabel } from './i18n.ts'

const MAIN_SITE = 'https://menggekkd.me'

const KNOWN_SECTIONS = ['docs', 'blog', 'wiki', 'lab', 'projects'] as const

function sectionIconFA(s: string): string {
  const icons: Record<string, string> = { docs: 'fa-solid fa-file-lines', blog: 'fa-solid fa-pen-to-square', wiki: 'fa-solid fa-book', lab: 'fa-solid fa-flask', projects: 'fa-solid fa-cubes' }
  return icons[s] || 'fa-solid fa-file-lines'
}

// ══════════════════════════════════════════════════════════════════════════════
// Section Layouts — unified content engine, different views per section
// ══════════════════════════════════════════════════════════════════════════════

type SectionLayoutFn = (docs: ReturnType<typeof getAdminDocuments>, folders: DocFolder[], section: string) => string

function sectionHeader(section: string, subtitle: string): string {
  return `
    <div class="dp-hero-banner">
      <div class="dp-hero-banner-inner">
        <div class="dp-section-back-nav">
          <a href="/" class="doc-back-btn"><i class="fa-solid fa-house"></i> <span>${t('nav.home')}</span></a>
          <i class="fa-solid fa-chevron-right doc-back-arrow"></i>
          <a href="/${section}" class="doc-back-btn is-current"><i class="${sectionIconFA(section)}"></i> <span>${sectionLabel(section)}</span></a>
        </div>
        <div class="dp-section-hero">
          <div class="dp-section-hero-icon"><i class="${sectionIconFA(section)}"></i></div>
          <div class="dp-section-hero-text">
            <h1>${sectionLabel(section)}</h1>
            <p>${subtitle}</p>
          </div>
        </div>
        <div class="dp-section-search" id="dp-section-search">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input class="dp-section-search-input" type="text" placeholder="${t('list.search', { section: sectionLabel(section) })}" />
        </div>
      </div>
    </div>`
}

function sectionFooter(section: string): string {
  return `<footer class="dp-footer-note"><p><a href="/"><i class="fa-solid fa-house"></i> ${t('nav.home')}</a> · ${sectionLabel(section)}</p></footer>`
}

function emptyState(section: string): string {
  return `
    <div class="dp-content-shell">
      <section class="dp-section">
        <div class="dp-empty">
          <i class="${sectionIconFA(section)}"></i>
          <h3>${t('list.emptyTitle')}</h3>
          <p>${t('list.emptyDesc', { section: sectionLabel(section) })}</p>
        </div>
      </section>
    </div>`
}

// ── Docs Layout: sidebar folder tree + multi-column card grid ─────────

function renderDocsLayout(docs: ReturnType<typeof getAdminDocuments>, folders: DocFolder[], section: string): string {
  if (docs.length === 0) return `<div class="doc-portal">${sectionHeader(section, sectionDesc(section) + ' · 0 ' + unitLabel('document', 0))}${emptyState(section)}${sectionFooter(section)}</div>`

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
    ${sectionHeader(section, sectionDesc(section) + ` · ${docs.length} ${unitLabel('document', docs.length)}`)}
    <div class="dp-content-shell">
      <div class="dp-docs-layout">
        <!-- Sidebar: folder navigation -->
        <aside class="dp-docs-sidebar">
          <div class="dp-sidebar-header">
            <h3><i class="fa-solid fa-layer-group"></i> ${t('folder.title')}</h3>
            <span class="dp-sidebar-header-count">${rootFolders.length}</span>
          </div>
          <ul class="dp-sidebar-tree">
            ${renderFolderTree(rootFolders, 0)}
            ${uncategorized.length > 0 ? `
            <li class="dp-sidebar-folder has-docs">
              <span class="dp-sidebar-folder-link" data-folder-id="__uncat__">
                <i class="fa-solid fa-ellipsis" style="color:var(--color-text-disabled);font-size:0.75rem"></i>
                <span>${t('folder.uncategorized')}</span>
                <span class="dp-sidebar-count">${uncategorized.length}</span>
              </span>
            </li>` : ''}
          </ul>
          ${docs.length > 0 ? `
          <div class="dp-sidebar-all">
            <span class="dp-sidebar-folder-link is-active" data-folder-id="__all__">
              <i class="fa-solid fa-grid-2" style="font-size:0.75rem"></i>
              <span>${t('folder.allDocs')}</span>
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
  if (docs.length === 0) return `<div class="doc-portal">${sectionHeader(section, t('blog.subtitle') + ' · 0 ' + unitLabel('post', 0))}${emptyState(section)}${sectionFooter(section)}</div>`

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
    ${sectionHeader(section, t('blog.subtitle') + ` · ${docs.length} ${unitLabel('post', docs.length)}`)}
    <div class="dp-content-shell">
      <div class="dp-blog-layout">
        <!-- Left: folder sidebar -->
        <aside class="dp-docs-sidebar">
          <div class="dp-sidebar-header">
            <h3><i class="fa-solid fa-layer-group"></i> ${t('folder.title')}</h3>
            <span class="dp-sidebar-header-count">${rootFolders.length}</span>
          </div>
          <ul class="dp-sidebar-tree">
            ${renderFolderTree(rootFolders, 0)}
            ${uncategorized.length > 0 ? `
            <li class="dp-sidebar-folder has-docs">
              <span class="dp-sidebar-folder-link" data-folder-id="__uncat__">
                <i class="fa-solid fa-ellipsis" style="color:var(--color-text-disabled);font-size:0.7rem"></i>
                <span>${t('folder.uncategorized')}</span>
                <span class="dp-sidebar-count">${uncategorized.length}</span>
              </span>
            </li>` : ''}
          </ul>
          ${docs.length > 0 ? `
          <div class="dp-sidebar-all">
            <span class="dp-sidebar-folder-link is-active" data-folder-id="__all__">
              <i class="fa-solid fa-grid-2" style="font-size:0.7rem"></i>
              <span>${t('folder.allPosts')}</span>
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
  if (docs.length === 0) return `<div class="doc-portal">${sectionHeader(section, t('wiki.subtitle') + ' · 0 ' + unitLabel('entry', 0))}${emptyState(section)}${sectionFooter(section)}</div>`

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
    ${sectionHeader(section, t('wiki.subtitle') + ` · ${docs.length} ${unitLabel('entry', docs.length)}`)}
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
  if (docs.length === 0) return `<div class="doc-portal">${sectionHeader(section, t('lab.subtitle') + ' · 0 ' + unitLabel('project', 0))}${emptyState(section)}${sectionFooter(section)}</div>`

  // Infer status from badges or meta
  function getStatus(d: ReturnType<typeof getAdminDocument>): { label: string; cls: string } {
    const badges = (d?.meta.badges || []) as string[]
    const lower = badges.map(b => b.toLowerCase())
    if (lower.some(b => b.includes('done') || b.includes('complete') || b.includes('completed')))
      return { label: t('lab.status.done'), cls: 'dp-lab-card-status--done' }
    if (lower.some(b => b.includes('wip') || b.includes('progress') || b.includes('active')))
      return { label: t('lab.status.wip'), cls: 'dp-lab-card-status--wip' }
    // Check if has a custom status field in meta
    const status = (d?.meta as any)?.status as string | undefined
    if (status === 'done') return { label: t('lab.status.done'), cls: 'dp-lab-card-status--done' }
    if (status === 'wip') return { label: t('lab.status.wip'), cls: 'dp-lab-card-status--wip' }
    return { label: '', cls: '' }
  }

  return `<div class="doc-portal">
    ${sectionHeader(section, t('lab.subtitle') + ` · ${docs.length} ${unitLabel('project', docs.length)}`)}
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
  if (docs.length === 0) return `<div class="doc-portal">${sectionHeader(section, t('projects.subtitle') + ' · 0 ' + unitLabel('project', 0))}${emptyState(section)}${sectionFooter(section)}</div>`

  // Sort by date descending
  const sorted = [...docs].sort((a, b) => (b.meta.date || b.updatedAt).localeCompare(a.meta.date || a.updatedAt))

  return `<div class="doc-portal">
    ${sectionHeader(section, t('projects.subtitle') + ` · ${docs.length} ${unitLabel('project', docs.length)}`)}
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

function initSectionSearch(section: string): void {
  const input = document.getElementById('dp-section-search')?.querySelector('input') as HTMLInputElement | null
  if (!input) return
  input.addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key === 'Enter') {
      const q = input.value.trim()
      if (q) window.location.href = `/search?q=${encodeURIComponent(q)}&section=${section}`
    }
  })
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

  // Mount header/footer once
  let headerFooterMounted = false

  /** Core render logic — called initially and on language change */
  async function renderContent(): Promise<void> {
    // ── Homepage ────────────────────────────────────────────────────────
    if (!slug && !section) {
      if (!headerFooterMounted) { mountHeader(); mountFooter(); headerFooterMounted = true }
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
              <h1 class="dp-hero-title">${t('home.title')}</h1>
              <p class="dp-hero-sub">${t('home.subtitle')}</p>
              <div class="dp-hero-search" id="dp-search-wrap">
                <i class="fa-solid fa-magnifying-glass"></i>
                <input class="dp-search-input" id="dp-search" type="text" placeholder="${t('home.search')}" />
                <span class="dp-search-hint">Press <kbd>Enter</kbd> to search</span>
              </div>
            </div>
          </div>
        </section>

        <div class="dp-content-shell">
          <!-- Section portals -->
          <section class="dp-section">
            <div class="dp-section-header">
              <h2>${t('home.sections')}</h2>
              <span class="dp-section-count">${totalDocs} ${unitLabel('document', totalDocs)} ${t('home.docsAcross')} ${sections.filter(s => s.count > 0).length} ${t('home.docsAcrossSuffix')}</span>
            </div>
            <div class="dp-portal-grid">
              ${sections.map(s => `
                <a href="/${s.id}" class="dp-portal-card${s.count === 0 ? ' dp-portal-card--empty' : ''}">
                  <div class="dp-portal-card-icon"><i class="${sectionIconFA(s.id)}"></i></div>
                  <div class="dp-portal-card-body">
                    <div class="dp-portal-card-title">${sectionLabel(s.id)}</div>
                    <div class="dp-portal-card-desc">${sectionDesc(s.id)}</div>
                    <div class="dp-portal-card-meta">
                      <span>${s.count} ${unitLabel('doc', s.count)}</span>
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
              <h2>${t('home.recent')}</h2>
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
              <h3>${t('home.emptyTitle')}</h3>
              <p>${t('home.emptyDesc')}</p>
            </div>
          </section>
          ` : ''}

          <!-- Footer note -->
          <footer class="dp-footer-note">
            <p>${t('home.footer')}</p>
          </footer>
        </div>
      </div>`

    // Search handler — navigate to /search page
    document.getElementById('dp-search')?.addEventListener('keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Enter') {
        const q = (e.target as HTMLInputElement).value.trim()
        if (q) window.location.href = `/search?q=${encodeURIComponent(q)}`
      }
    })

    return
  }

  // ── Search page ───────────────────────────────────────────────────────
  if (segments[0] === 'search') {
    mountHeader()
    mountFooter()
    setTimeout(fixNavLinks, 0)

    const params = new URLSearchParams(window.location.search)
    const query = params.get('q') || ''
    const filterSection = params.get('section') || ''

    const publicDocs = getAdminDocuments().filter(d => d.visibility === 'public')

    // Search function
    function searchDocs(q: string, sec: string) {
      const lower = q.toLowerCase()
      return publicDocs.filter(d => {
        if (sec && d.section !== sec) return false
        const title = typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || '')
        const summary = typeof d.meta.summary === 'string' ? d.meta.summary : (d.meta.summary?.en || '')
        return title.toLowerCase().includes(lower) ||
               d.slug.toLowerCase().includes(lower) ||
               summary.toLowerCase().includes(lower)
      })
    }

    const results = query ? searchDocs(query, filterSection) : []
    const sectionCounts = (KNOWN_SECTIONS as readonly string[]).map(s => ({
      id: s, count: searchDocs(query, s).length
    }))

    const totalAll = results.length

    app.innerHTML = `<div class="doc-portal">
      <div class="dp-hero-banner">
        <div class="dp-hero-banner-inner" style="max-width:900px">
        <div class="dp-section-back-nav">
          <a href="/" class="doc-back-btn"><i class="fa-solid fa-house"></i> <span>${t('nav.home')}</span></a>
        </div>
          <div class="dp-search-hero">
            <div class="dp-search-bar-lg" id="dp-search-bar-lg">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input class="dp-search-input-lg" id="dp-search-input-lg" type="text" value="${escHtml(query)}" placeholder="${t('search.placeholder')}" />
              ${query ? `<button class="dp-search-clear" id="dp-search-clear"><i class="fa-solid fa-xmark"></i></button>` : ''}
            </div>
          </div>
          <!-- Pre-selection bar -->
          <div class="dp-search-filters" id="dp-search-filters">
            <button class="dp-filter-chip${!filterSection ? ' is-active' : ''}" data-section="">${t('search.all')}<span class="dp-filter-count">${publicDocs.filter(d => searchDocs(query, '').includes(d)).length}</span></button>
            ${sectionCounts.map(s => `
            <button class="dp-filter-chip${filterSection === s.id ? ' is-active' : ''}" data-section="${s.id}">
              <i class="${sectionIconFA(s.id)}"></i> ${sectionLabel(s.id)}<span class="dp-filter-count">${s.count}</span>
            </button>`).join('')}
          </div>
        </div>
      </div>
      <div class="dp-content-shell" style="max-width:900px">
        ${query ? `
        <div class="dp-search-stats">${totalAll} ${totalAll !== 1 ? t('search.resultsFor') : t('search.resultFor')} <strong>"${escHtml(query)}"</strong>${filterSection ? ` ${t('search.in')} ${sectionLabel(filterSection)}` : ''}</div>
        ${totalAll > 0 ? `
        <div class="dp-search-results">
          ${results.map(d => `
          <a href="/${d.section}/${d.slug}" class="dp-search-result-card">
            <div class="dp-sr-header">
              <span class="dp-sr-section"><i class="${sectionIconFA(d.section)}"></i> ${sectionLabel(d.section)}</span>
              <span class="dp-sr-path">/${d.section}/${d.slug}</span>
            </div>
            <h3 class="dp-sr-title">${escHtml(typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || d.slug))}</h3>
            <p class="dp-sr-snippet">${escHtml(typeof d.meta.summary === 'string' ? d.meta.summary : (d.meta.summary?.en || 'No description'))}</p>
            <div class="dp-sr-footer">
              ${d.meta.date ? `<span><i class="fa-regular fa-calendar"></i> ${d.meta.date}</span>` : ''}
              ${(d.meta.badges || []).length > 0 ? `<span class="dp-doc-card-badges">${(d.meta.badges as string[]).map(b => `<span class="dp-badge">${escHtml(b)}</span>`).join('')}</span>` : ''}
            </div>
          </a>`).join('')}
        </div>
        ` : `
        <div class="dp-empty">
          <i class="fa-solid fa-magnifying-glass"></i>
          <h3>${t('search.noResults')}</h3>
          <p>${t('search.noResultsDesc')}</p>
        </div>`}
        ` : `
        <div class="dp-empty">
          <i class="fa-solid fa-magnifying-glass"></i>
          <h3>${t('search.noQuery')}</h3>
          <p>${t('search.noQueryDesc')}</p>
        </div>`}
        <footer class="dp-footer-note">
          <p><a href="/"><i class="fa-solid fa-house"></i> ${t('nav.home')}</a> · Search</p>
        </footer>
      </div>
    </div>`

    // Pre-selection chip click
    document.querySelectorAll('.dp-filter-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const sec = (chip as HTMLElement).dataset.section || ''
        const q = (document.getElementById('dp-search-input-lg') as HTMLInputElement).value.trim()
        const newParams = new URLSearchParams()
        if (q) newParams.set('q', q)
        if (sec) newParams.set('section', sec)
        window.location.href = `/search${newParams.toString() ? '?' + newParams.toString() : ''}`
      })
    })

    // Search input handler
    document.getElementById('dp-search-input-lg')?.addEventListener('keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Enter') {
        const q = (e.target as HTMLInputElement).value.trim()
        const newParams = new URLSearchParams()
        if (q) newParams.set('q', q)
        if (filterSection) newParams.set('section', filterSection)
        window.location.href = `/search${newParams.toString() ? '?' + newParams.toString() : ''}`
      }
    })

    // Clear button
    document.getElementById('dp-search-clear')?.addEventListener('click', () => {
      const newParams = new URLSearchParams()
      if (filterSection) newParams.set('section', filterSection)
      window.location.href = `/search${newParams.toString() ? '?' + newParams.toString() : ''}`
    })

    return
  }

  // ── Section listing ───────────────────────────────────────────────────
  if (!slug && section) {
    if (!headerFooterMounted) { mountHeader(); mountFooter(); headerFooterMounted = true }
    setTimeout(fixNavLinks, 0)

    const docs = getAdminDocuments().filter(d => d.visibility === 'public' && d.section === section)
    const folders = await fetchDocFolders(section)

    // Dispatch to section-specific layout
    const layoutFn = sectionLayouts[section] || renderDocsLayout
    app.innerHTML = layoutFn(docs, folders, section)

    // Init timeline for blog section
    if (section === 'blog') initBlogTimeline()

    // Init section search bar
    initSectionSearch(section)

    return
  }
  } // end renderContent

  // ── Document page ─────────────────────────────────────────────────────
  const isDocPage = slug && !(segments[0] === 'search')

  // Only call renderContent for listing/search pages, not document pages
  if (!isDocPage) {
    await renderContent()

    // Re-render on language change for listing/search pages
    window.addEventListener('language-changed', async () => {
      await renderContent()
    })
    return
  }

  let doc = getAdminDocument(slug)
  if (!doc && section) {
    doc = getAdminDocuments().find(d => d.section === section && d.slug === slug)
  }
  if (!doc) {
    app.innerHTML = `<div class="docs-state"><i class="fa-solid fa-file-circle-xmark"></i><h2>Not found</h2><p>"${slug}" ${t('error.notFound')}</p><a href="https://menggekkd.me" style="color:var(--color-accent)">${t('error.back')}</a></div>`
    return
  }

  if (doc.visibility === 'private') {
    const hasAuth = document.cookie.split(';').some(c => c.trim().startsWith('admin_auth='))
    if (!hasAuth) {
      app.innerHTML = `<div class="docs-state"><i class="fa-solid fa-lock"></i><h2>Access Denied</h2><p>${t('error.private')} <a href="https://admin.menggekkd.me" style="color:var(--color-accent)">${t('error.login')}</a> to view it.</p><a href="https://menggekkd.me" style="color:var(--color-accent)">${t('error.back')}</a></div>`
      return
    }
  }

  function renderWithLang(lang: 'en' | 'zh'): void {
    const data = adminDocToIDocumentData(doc!, lang)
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

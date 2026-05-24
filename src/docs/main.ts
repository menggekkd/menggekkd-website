/**
 * docs.menggekkd.me — Document Viewer SPA
 * Client-side rendered document pages.
 * Reads slug from window.location.pathname (e.g., /my-doc)
 */
import '../styles/variables.css'
import '../styles/reset.css'
import '../styles/typography.css'
import '../styles/document.css'

import { initDataBridge, getAdminDocument } from '../admin/data/bridge.ts'
import { adminDocToIDocumentData } from '../admin/data/bridge.ts'
import { getLang, setLang, getLocalized } from '../data/i18n.ts'
import { setupCodeBlockCopy } from '../components/DocumentPage.ts'
import type { LocalizedString } from '../data/i18n.ts'

function opt(s: LocalizedString | string | undefined, lang: string): string {
  if (!s) return ''
  if (typeof s === 'string') return s
  return getLocalized(s, lang as 'en' | 'zh')
}

async function init(): Promise<void> {
  const root = document.getElementById('docs-root')!
  root.innerHTML = `<div class="docs-loading"><i class="fa-solid fa-spinner fa-spin"></i><p>Loading document...</p></div>`
  await initDataBridge()

  const path = window.location.pathname.replace(/\/$/, '')
  const slug = path.split('/').pop() || ''
  if (!slug) {
    root.innerHTML = `<div class="docs-state"><i class="fa-solid fa-file-circle-question"></i><h2>No document specified</h2><p>Visit <code>docs.menggekkd.me/your-slug</code></p></div>`
    return
  }

  const doc = getAdminDocument(slug)
  if (!doc) {
    root.innerHTML = `<div class="docs-state"><i class="fa-solid fa-file-circle-xmark"></i><h2>Not found</h2><p>"${slug}" does not exist.</p><a href="https://menggekkd.me" style="color:var(--color-accent)">Back to menggekkd.me</a></div>`
    return
  }
  renderDoc(doc, root, slug)
}

function renderDoc(doc: ReturnType<typeof getAdminDocument>, root: HTMLElement, slug: string): void {
  if (!doc) return
  const lang = getLang()
  const data = adminDocToIDocumentData(doc, lang)
  const title = opt(data.meta.title, lang)
  const content = typeof data.content === 'string' ? data.content : getLocalized(data.content, lang)
  const summary = opt(data.meta.summary, lang)
  const dateLabel = opt(data.meta.dateLabel, lang)
  const dateDisplay = opt(data.meta.dateDisplay, lang)
  const eyebrow = opt(data.meta.eyebrow, lang)
  const badges = ((data.meta.badges || []) as string[]).map((b: string) => `<span class="doc-badge">${b}</span>`).join('')

  document.title = `${title} · Docs`

  root.innerHTML = `
    <div class="doc-page">
      <div class="doc-shell">
        <div class="doc-meta-section">
          ${eyebrow ? `<div class="doc-eyebrow">${eyebrow}</div>` : ''}
          <h1 class="doc-title">${title}</h1>
          ${summary ? `<p class="doc-summary">${summary}</p>` : ''}
          <div class="doc-meta-row">
            ${badges ? `<div class="doc-badges">${badges}</div>` : ''}
            ${data.meta.date ? `<span class="doc-date">${dateLabel}: ${dateDisplay || data.meta.date}</span>` : ''}
          </div>
          <div style="margin-top:12px;display:flex;gap:6px;align-items:center">
            <span style="font-size:0.7rem;color:var(--color-text-disabled);text-transform:uppercase;letter-spacing:0.06em">Language</span>
            <button class="doc-lang-btn${lang === 'en' ? ' active' : ''}" data-lang="en">EN</button>
            <button class="doc-lang-btn${lang === 'zh' ? ' active' : ''}" data-lang="zh">中文</button>
            <span style="flex:1"></span>
            <a href="https://menggekkd.me" style="font-size:0.78rem;color:var(--color-accent);text-decoration:none">menggekkd.me</a>
          </div>
        </div>
        <div class="doc-section-divider" aria-hidden="true"></div>
        <div class="doc-content-row">
          <main class="doc-main" id="doc-main">
            <div class="markdown-body">${content}</div>
          </main>
        </div>
      </div>
    </div>`

  const mdBody = root.querySelector('.markdown-body')
  if (mdBody) setupCodeBlockCopy(mdBody as HTMLElement)

  root.querySelectorAll('.doc-lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const newLang = btn.getAttribute('data-lang') as 'en' | 'zh'
      if (newLang && newLang !== lang) {
        setLang(newLang)
        renderDoc(doc, root, slug)
      }
    })
  })
}

init()

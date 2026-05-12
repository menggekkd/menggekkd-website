// Document page entry point
import '../style.css'
import '../styles/document.css'

import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
import { DocumentTOC } from '../components/DocumentTOC.ts'
import { setupExternalLinkInterceptor } from '../utils/interceptor.ts'
import type { IDocumentData } from '../data/document.ts'
import { sampleDocument } from '../data/document.ts'
import { updateSEO } from '../utils/seo.ts'

setupExternalLinkInterceptor()

/**
 * Initialise the document page.
 *
 * DOM structure produced:
 *
 *   #app.doc-page
 *     .doc-shell                          ← centering wrapper
 *       header.doc-meta-section           ← title / summary / date (no bg)
 *       div.doc-section-divider           ← full-width rule
 *       div.doc-content-row               ← 2-column grid
 *         main.doc-main                   ← markdown body (no bg)
 *         aside.doc-sidebar               ← sticky panel, TOC appended here
 */
export function initDocumentPage(data: IDocumentData): void {
  // ── Global shell ──────────────────────────────────────────────────────────
  mountHeader()
  mountFooter()

  // ── Root ──────────────────────────────────────────────────────────────────
  const app = document.getElementById('app')!
  app.className = 'doc-page'

  const shell = document.createElement('div')
  shell.className = 'doc-shell'

  // ══════════════════════════════════════════════════════════════════════════
  // SECTION 1 — Meta (full-width, no background)
  // ══════════════════════════════════════════════════════════════════════════
  const metaSection = document.createElement('header')
  metaSection.className = 'doc-meta-section'

  const title = document.createElement('h1')
  title.className = 'doc-title'
  title.textContent = data.meta.title

  const summary = document.createElement('p')
  summary.className = 'doc-summary'
  summary.textContent = data.meta.summary

  const meta = document.createElement('div')
  meta.className = 'doc-meta'

  const metaLabel = document.createElement('span')
  metaLabel.className = 'doc-meta-label'
  metaLabel.textContent = 'Last updated'

  const metaDate = document.createElement('time')
  metaDate.dateTime = data.meta.lastUpdated
  metaDate.textContent = new Date(data.meta.lastUpdated).toLocaleDateString(undefined, {
    year: 'numeric', month: 'long', day: 'numeric',
  })

  meta.append(metaLabel, metaDate)
  metaSection.append(title, summary, meta)

  // ── Divider ───────────────────────────────────────────────────────────────
  const divider = document.createElement('div')
  divider.className = 'doc-section-divider'
  divider.setAttribute('aria-hidden', 'true')

  // ══════════════════════════════════════════════════════════════════════════
  // SECTION 2 — Content row: Markdown (left) + Sidebar (right)
  // ══════════════════════════════════════════════════════════════════════════
  const contentRow = document.createElement('div')
  contentRow.className = 'doc-content-row'

  // Markdown column — no wrapping glass card
  const main = document.createElement('main')
  main.className = 'doc-main'
  main.id = 'doc-main'

  const markdownBody = document.createElement('div')
  markdownBody.className = 'markdown-body'
  markdownBody.innerHTML = data.content  // caller is responsible for sanitisation

  main.appendChild(markdownBody)

  // Sidebar column — sticky; TOC will be appended into this by DocumentTOC
  const sidebar = document.createElement('aside')
  sidebar.className = 'doc-sidebar'
  sidebar.id = 'doc-sidebar'
  sidebar.setAttribute('aria-label', 'Table of contents')

  contentRow.append(main, sidebar)

  // Assemble
  shell.append(metaSection, divider, contentRow)
  app.appendChild(shell)

  // ── TOC (must init AFTER markdown-body is in DOM) ─────────────────────────
  new DocumentTOC(markdownBody, sidebar)

  updateSEO({
    title: data.meta.title,
    description: data.meta.summary,
    canonicalPath: '/document.html',
    type: 'article'
  })
}

// ── Auto-init with sample data ────────────────────────────────────────────────
// Replace `sampleDocument` with a real IDocumentData object for production.
initDocumentPage(sampleDocument)

/**
 * DocumentTOC — Dynamic Sticky Table of Contents
 * ─────────────────────────────────────────────────────────────────────────────
 * Scans all h1/h2/h3 inside a content element, assigns slug IDs,
 * builds a nested TOC list, and highlights the active item via
 * IntersectionObserver (never a scroll listener).
 *
 * Usage:
 *   const toc = new DocumentTOC(contentEl, sidebarEl)
 *   // later: toc.destroy()
 */

import { getLang } from '../../data/i18n.ts'
interface HeadingEntry {
  el:    HTMLHeadingElement
  id:    string
  level: 1 | 2 | 3
  text:  string
  link:  HTMLAnchorElement
}

/** Convert heading text to a URL-safe slug (supports CJK characters). */
function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w\u4e00-\u9fa5-]/g, '')
    .replace(/--+/g, '-')
    .replace(/^-|-$/g, '') || 'section'
}

export class DocumentTOC {
  private entries:  HeadingEntry[] = []
  private observer: IntersectionObserver | null = null
  private tocRoot:  HTMLElement

  constructor(contentEl: HTMLElement, sidebarEl: HTMLElement) {
    this.tocRoot = document.createElement('nav')
    this.tocRoot.className = 'doc-toc'
    this.tocRoot.setAttribute('aria-label', 'Table of contents')

    this.extractHeadings(contentEl)
    this.buildTOC()
    this.initObserver()

    sidebarEl.appendChild(this.tocRoot)
  }

  // ── Step 1: Extract + assign IDs ──────────────────────────────────────────
  private extractHeadings(contentEl: HTMLElement): void {
    const usedSlugs: Record<string, number> = {}

    contentEl.querySelectorAll<HTMLHeadingElement>('h1, h2, h3').forEach(el => {
      const level = parseInt(el.tagName[1], 10) as 1 | 2 | 3
      const text  = el.textContent?.trim() ?? ''
      let   slug  = slugify(text)

      // Deduplicate: append counter if slug already used
      if (usedSlugs[slug] !== undefined) {
        usedSlugs[slug]++
        slug = `${slug}-${usedSlugs[slug]}`
      } else {
        usedSlugs[slug] = 0
      }

      el.id = slug

      // Placeholder link (populated in buildTOC)
      const link = document.createElement('a')
      this.entries.push({ el, id: slug, level, text, link })
    })
  }

  // ── Step 2: Build TOC DOM ─────────────────────────────────────────────────
  private buildTOC(): void {
    if (!this.entries.length) {
      this.tocRoot.innerHTML =
        '<p class="doc-toc-empty">No headings found</p>'
      return
    }

    const label = document.createElement('p')
    const lang = getLang()
    label.className = 'doc-toc-label'
    label.textContent = lang === 'zh' ? '目录' : 'Contents'
    this.tocRoot.appendChild(label)

    const list = document.createElement('ul')
    list.className = 'doc-toc-list'

    this.entries.forEach(entry => {
      const li = document.createElement('li')
      li.className = `doc-toc-item doc-toc-h${entry.level}`
      li.dataset['id'] = entry.id

      entry.link.href        = `#${entry.id}`
      entry.link.textContent = entry.text
      entry.link.className   = 'doc-toc-link'

      // Precise smooth scroll — avoids ambiguity when headings are close together
      entry.link.addEventListener('click', e => {
        e.preventDefault()
        const el = document.getElementById(entry.id)
        if (!el) return
        const headerH = 72 // --header-height
        const offset = 28  // breathing room
        const top = el.getBoundingClientRect().top + window.scrollY - headerH - offset
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
      })

      li.appendChild(entry.link)
      list.appendChild(li)
    })

    this.tocRoot.appendChild(list)
  }

  // ── Step 3: IntersectionObserver for active highlight ────────────────────
  private initObserver(): void {
    if (!this.entries.length) return

    // rootMargin: only fire when heading enters the top 20% of the viewport.
    // This ensures TOC reflects what the reader is currently viewing.
    this.observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            this.setActive(entry.target.id)
          }
        })
      },
      {
        rootMargin: '0px 0px -80% 0px',
        threshold:  0,
      }
    )

    this.entries.forEach(e => this.observer!.observe(e.el))

    // Set first heading active on load
    if (this.entries[0]) this.setActive(this.entries[0].id)
  }

  private setActive(id: string): void {
    this.entries.forEach(e => {
      const isActive = e.id === id
      e.link.classList.toggle('active', isActive)
    })
  }

  // ── Lifecycle ─────────────────────────────────────────────────────────────
  destroy(): void {
    this.observer?.disconnect()
    this.observer = null
    this.tocRoot.remove()
  }
}

/**
 * Data Bridge — Connects admin panel with website content
 * ─────────────────────────────────────────────────────────────────────────────
 * Provides a unified read/write layer for all content types.
 *
 * Architecture:
 *   Admin edits → localStorage (dev) / KV via Worker (prod)
 *   Website reads → bridge (checks localStorage/KV, falls back to built-in)
 *
 * This allows the admin panel to edit site content and see changes reflected
 * on the actual website without rebuilding.
 */

import type { Artwork } from '../../data/artworks.ts'
import type { EmbedItem } from '../../data/embeds.ts'
import type { IWorkProcess } from '../../data/work-process.ts'
import type { IDocumentData, IDocumentMeta } from '../../data/document.ts'

// ══════════════════════════════════════════════════════════════════════════════
// Storage Keys
// ══════════════════════════════════════════════════════════════════════════════

const KEYS = {
  artworks:      'admin_data_artworks',
  embeds:        'admin_data_embeds',
  workProcesses: 'admin_data_workProcesses',
  documents:     'admin_data_documents',
  documentMeta:  'admin_data_documentMeta',
} as const

// ══════════════════════════════════════════════════════════════════════════════
// Generic read/write helpers
// ══════════════════════════════════════════════════════════════════════════════

function readStore<T>(key: string): T[] {
  try { return JSON.parse(localStorage.getItem(key) || '[]') } catch { return [] }
}

function writeStore<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data))
  // Dispatch event so website components can refresh in real-time
  window.dispatchEvent(new CustomEvent('admin-data-changed', { detail: { key } }))
}

// ══════════════════════════════════════════════════════════════════════════════
// Artworks
// ══════════════════════════════════════════════════════════════════════════════

export function getAdminArtworks(): Artwork[] {
  return readStore<Artwork>(KEYS.artworks)
}

export function saveAdminArtworks(data: Artwork[]): void {
  writeStore(KEYS.artworks, data)
}

/** Merge: admin overrides take priority over built-in */
export function getMergedArtworks(builtIn: Artwork[]): Artwork[] {
  const admin = getAdminArtworks()
  if (admin.length === 0) return builtIn
  const adminIds = new Set(admin.map(a => a.id))
  const merged = builtIn.filter(a => !adminIds.has(a.id))
  return [...admin, ...merged]
}

// ══════════════════════════════════════════════════════════════════════════════
// Embeds
// ══════════════════════════════════════════════════════════════════════════════

export function getAdminEmbeds(): EmbedItem[] {
  return readStore<EmbedItem>(KEYS.embeds)
}

export function saveAdminEmbeds(data: EmbedItem[]): void {
  writeStore(KEYS.embeds, data)
}

export function getMergedEmbeds(builtIn: EmbedItem[]): EmbedItem[] {
  const admin = getAdminEmbeds()
  if (admin.length === 0) return builtIn
  const adminIds = new Set(admin.map(e => e.id))
  const merged = builtIn.filter(e => !adminIds.has(e.id))
  return [...admin, ...merged]
}

// ══════════════════════════════════════════════════════════════════════════════
// Work Processes
// ══════════════════════════════════════════════════════════════════════════════

export function getAdminWorkProcesses(): IWorkProcess[] {
  return readStore<IWorkProcess>(KEYS.workProcesses)
}

export function saveAdminWorkProcesses(data: IWorkProcess[]): void {
  writeStore(KEYS.workProcesses, data)
}

export function getMergedWorkProcesses(builtIn: IWorkProcess[]): IWorkProcess[] {
  const admin = getAdminWorkProcesses()
  if (admin.length === 0) return builtIn
  const adminIds = new Set(admin.map(w => w.id))
  const merged = builtIn.filter(w => !adminIds.has(w.id))
  return [...admin, ...merged]
}

// ══════════════════════════════════════════════════════════════════════════════
// Documents
// ══════════════════════════════════════════════════════════════════════════════

export interface AdminDocument {
  slug: string
  meta: IDocumentMeta
  rawContent: { en: string; zh: string }
  createdAt: string
  updatedAt: string
}

export function getAdminDocuments(): AdminDocument[] {
  return readStore<AdminDocument>(KEYS.documents)
}

export function saveAdminDocuments(data: AdminDocument[]): void {
  writeStore(KEYS.documents, data)
}

export function getAdminDocument(slug: string): AdminDocument | undefined {
  return getAdminDocuments().find(d => d.slug === slug)
}

export function saveAdminDocument(doc: AdminDocument): void {
  const docs = getAdminDocuments()
  const idx = docs.findIndex(d => d.slug === doc.slug)
  if (idx >= 0) docs[idx] = doc
  else docs.push(doc)
  saveAdminDocuments(docs)
}

export function deleteAdminDocument(slug: string): void {
  const docs = getAdminDocuments().filter(d => d.slug !== slug)
  saveAdminDocuments(docs)
}

/** Convert AdminDocument to IDocumentData for the document page renderer */
export function adminDocToIDocumentData(doc: AdminDocument, _lang: 'en' | 'zh'): IDocumentData {
  return {
    meta: doc.meta,
    content: {
      en: simpleMarkdownToHtml(doc.rawContent.en),
      zh: simpleMarkdownToHtml(doc.rawContent.zh),
    },
    rawContent: doc.rawContent,
    seo: {
      canonicalPath: `/document?slug=${doc.slug}`,
      type: 'article',
    },
  }
}

/** Very basic Markdown → HTML converter */
function simpleMarkdownToHtml(md: string): string {
  return md
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>')
}

// ══════════════════════════════════════════════════════════════════════════════
// Export helpers — download data as JSON files
// ══════════════════════════════════════════════════════════════════════════════

export function downloadAsJSON(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function downloadDocAsMarkdown(doc: AdminDocument): void {
  const frontmatter = JSON.stringify({
    title: doc.meta.title,
    summary: doc.meta.summary,
    date: doc.meta.date,
    dateLabel: doc.meta.dateLabel,
    dateDisplay: doc.meta.dateDisplay,
    badges: doc.meta.badges,
    canonicalPath: `/document?slug=${doc.slug}`,
    type: 'article',
  }, null, 2)

  const content = `---
${frontmatter}
---

${doc.rawContent.en}

:::lang zh
${doc.rawContent.zh}
:::
`
  const blob = new Blob([content], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${doc.slug}.md`
  a.click()
  URL.revokeObjectURL(url)
}

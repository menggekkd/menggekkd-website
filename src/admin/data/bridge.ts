/**
 * Admin Content Bridge
 * ─────────────────────────────────────────────────────────────────────────────
 * Compatibility exports for admin modules. Shared content state and API access
 * live in src/shared/content/contentBridge.ts so public/docs code does not
 * depend on src/admin.
 */

import type { AdminDocument } from '../../shared/contracts/index.ts'
import { buildDocsDocumentHref } from '../../docs/routing.ts'

export {
  adminDocToIDocumentData,
  deleteAdminDocument,
  deleteDocFolder,
  fetchAdminDocument,
  fetchDocFolders,
  getAdminArtworks,
  getAdminDocument,
  getAdminDocuments,
  getAdminEmbeds,
  getAdminWorkProcesses,
  getMergedArtworks,
  getMergedEmbeds,
  getMergedWorkProcesses,
  initDataBridge,
  renameDocFolder,
  saveAdminArtworks,
  saveAdminDocument,
  saveAdminDocuments,
  saveAdminEmbeds,
  saveAdminWorkProcesses,
  saveDocFolders,
  type AdminDocument,
  type DocFolder,
} from '../../shared/content/contentBridge.ts'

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
    canonicalPath: buildDocsDocumentHref(doc.section, doc.slug),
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

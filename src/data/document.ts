/**
 * Document Engine
 * ─────────────────────────────────────────────────────────────────────────────
 * Parses Markdown files with frontmatter into document data that can be reused
 * by standalone pages, future admin tools, or other content-driven modules.
 *
 * Recommended file shape:
 *
 * ---
 * {
 *   "title": { "en": "Document Template", "zh": "文档模板" },
 *   "summary": { "en": "Short abstract.", "zh": "简短摘要。" },
 *   "date": "2026-05-15",
 *   "dateLabel": { "en": "Last updated", "zh": "最后更新" },
 *   "dateDisplay": { "en": "May 15, 2026", "zh": "2026 年 5 月 15 日" },
 *   "badges": ["Internal Template"],
 *   "canonicalPath": "/document",
 *   "type": "article"
 * }
 * ---
 *
 * Shared Markdown content
 *
 * :::lang zh
 * 中文正文。
 * :::
 *
 * :::lang en
 * English content.
 * :::
 */

import { parseFrontmatter, normaliseDocument } from './documentFrontmatter.ts'
import { parseLocalizedMarkdownBody, renderLocalizedMarkdown } from './documentLocalization.ts'
import type { IDocumentData, IDocumentParseOptions } from './documentTypes.ts'

export type {
  DocumentLanguage,
  DocumentSEOType,
  IDocumentData,
  IDocumentFrontmatter,
  IDocumentMeta,
  IDocumentMetaItem,
  IDocumentParseOptions,
  IDocumentSEO,
} from './documentTypes.ts'
export { renderMarkdown } from './documentMarkdown.ts'

export function parseMarkdownDocument(raw: string, options: IDocumentParseOptions = {}): IDocumentData {
  const { frontmatter, body } = parseFrontmatter(raw)
  const rawContent = parseLocalizedMarkdownBody(body)
  return normaliseDocument(frontmatter, renderLocalizedMarkdown(rawContent), rawContent, options)
}

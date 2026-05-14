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

import type { LocalizedString } from './i18n.ts'

export type DocumentSEOType = 'website' | 'profile' | 'article'
export type DocumentLanguage = 'en' | 'zh'

export interface IDocumentMetaItem {
  label: LocalizedString
  value: LocalizedString
}

/** Metadata displayed in the document header. */
export interface IDocumentMeta {
  title: LocalizedString
  summary?: LocalizedString
  /** Machine-readable date, usually ISO 8601. */
  date?: string
  /** Label shown before the date, e.g. "Last updated". */
  dateLabel?: LocalizedString
  /** Optional display override; useful when the author wants exact wording. */
  dateDisplay?: LocalizedString
  eyebrow?: LocalizedString
  badges?: LocalizedString[]
  items?: IDocumentMetaItem[]
}

export interface IDocumentSEO {
  canonicalPath?: string
  type?: DocumentSEOType
  image?: string
}

export interface IDocumentData {
  meta: IDocumentMeta
  /** Rendered HTML string generated from Markdown. Can be localized. */
  content: LocalizedString
  /** Raw Markdown body without frontmatter, kept for editor/admin workflows. Can be localized. */
  rawContent: LocalizedString
  seo?: IDocumentSEO
}

export interface IDocumentFrontmatter extends IDocumentMeta, IDocumentSEO {
  contentClass?: string
}

export interface IDocumentParseOptions {
  fallbackMeta?: Partial<IDocumentMeta>
  seo?: IDocumentSEO
}

interface FrontmatterResult {
  frontmatter: Record<string, unknown>
  body: string
}

interface CodeFenceInfo {
  language: string
  label: string
}

const FRONTMATTER_RE = /^---\s*\n([\s\S]*?)\n---\s*\n?/
const LANG_BLOCK_START_RE = /^:::\s*(?:lang\s+)?(en|zh)\s*$/i
const LANG_BLOCK_END_RE = /^:::\s*$/
const DOCUMENT_LANGS: DocumentLanguage[] = ['en', 'zh']

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeAttr(value: string): string {
  return escapeHtml(value).replace(/`/g, '&#96;')
}

function parseFrontmatter(raw: string): FrontmatterResult {
  const match = raw.match(FRONTMATTER_RE)
  if (!match) return { frontmatter: {}, body: raw.trim() }

  const source = match[1].trim()
  const body = raw.slice(match[0].length).trim()

  if (!source) return { frontmatter: {}, body }

  try {
    return { frontmatter: JSON.parse(source) as Record<string, unknown>, body }
  } catch {
    return { frontmatter: parseYamlLikeFrontmatter(source), body }
  }
}

function parseYamlLikeFrontmatter(source: string): Record<string, unknown> {
  const result: Record<string, unknown> = {}

  source.split('\n').forEach(line => {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) return

    const separator = trimmed.indexOf(':')
    if (separator < 0) return

    const key = trimmed.slice(0, separator).trim()
    const rawValue = trimmed.slice(separator + 1).trim()

    if (!key) return
    result[key] = parseScalar(rawValue)
  })

  return result
}

function parseScalar(value: string): unknown {
  const unquoted = value.replace(/^['"]|['"]$/g, '')
  if (value === 'true') return true
  if (value === 'false') return false
  if (/^\[.*\]$/.test(value)) {
    return value
      .slice(1, -1)
      .split(',')
      .map(item => item.trim().replace(/^['"]|['"]$/g, ''))
      .filter(Boolean)
  }
  return unquoted
}

function getFallbackText(fallback: LocalizedString, lang: 'en' | 'zh'): string {
  if (typeof fallback === 'string') return fallback
  return fallback[lang] ?? fallback.en ?? fallback.zh ?? ''
}

function hasLocalizedText(value: LocalizedString): boolean {
  if (typeof value === 'string') return value.length > 0
  return Boolean(value.en || value.zh)
}

function asLocalized(value: unknown, fallback: LocalizedString = ''): LocalizedString {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const record = value as Partial<Record<'en' | 'zh', unknown>>
    return {
      en: typeof record.en === 'string' ? record.en : getFallbackText(fallback, 'en'),
      zh: typeof record.zh === 'string' ? record.zh : getFallbackText(fallback, 'zh'),
    }
  }
  return fallback
}

function asLocalizedArray(value: unknown): LocalizedString[] {
  if (!Array.isArray(value)) return []
  return value.map(item => asLocalized(item)).filter(hasLocalizedText)
}

function asMetaItems(value: unknown): IDocumentMetaItem[] {
  if (!Array.isArray(value)) return []
  return value.flatMap(item => {
    if (!item || typeof item !== 'object') return []
    const record = item as Record<string, unknown>
    return [{
      label: asLocalized(record.label),
      value: asLocalized(record.value),
    }]
  })
}

function normaliseDocument(
  frontmatter: Record<string, unknown>,
  content: LocalizedString,
  rawContent: LocalizedString,
  options: IDocumentParseOptions,
): IDocumentData {
  const fallback = options.fallbackMeta ?? {}
  const badges = asLocalizedArray(frontmatter.badges)
  const items = asMetaItems(frontmatter.items)

  const meta: IDocumentMeta = {
    title: asLocalized(frontmatter.title, fallback.title ?? 'Untitled Document'),
    summary: asLocalized(frontmatter.summary, fallback.summary ?? ''),
    date: typeof frontmatter.date === 'string'
      ? frontmatter.date
      : (typeof frontmatter.lastUpdated === 'string' ? frontmatter.lastUpdated : fallback.date),
    dateLabel: asLocalized(frontmatter.dateLabel, fallback.dateLabel ?? 'Last updated'),
    dateDisplay: frontmatter.dateDisplay
      ? asLocalized(frontmatter.dateDisplay)
      : fallback.dateDisplay,
    eyebrow: frontmatter.eyebrow
      ? asLocalized(frontmatter.eyebrow)
      : fallback.eyebrow,
    badges: badges.length
      ? badges
      : fallback.badges,
    items: items.length
      ? items
      : fallback.items,
  }

  return {
    meta,
    content,
    rawContent,
    seo: {
      canonicalPath: typeof frontmatter.canonicalPath === 'string'
        ? frontmatter.canonicalPath
        : options.seo?.canonicalPath,
      type: isSEOType(frontmatter.type) ? frontmatter.type : options.seo?.type,
      image: typeof frontmatter.image === 'string' ? frontmatter.image : options.seo?.image,
    },
  }
}

function isSEOType(value: unknown): value is DocumentSEOType {
  return value === 'website' || value === 'profile' || value === 'article'
}

function renderInlineMarkdown(source: string): string {
  let html = escapeHtml(source)

  html = html.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]+)")?\)/g, (_match, alt, src, title) => {
    const titleAttr = title ? ` title="${escapeAttr(title)}"` : ''
    return `<img src="${escapeAttr(src)}" alt="${escapeAttr(alt)}"${titleAttr} loading="lazy">`
  })

  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]+)")?\)/g, (_match, text, href, title) => {
    const titleAttr = title ? ` title="${escapeAttr(title)}"` : ''
    return `<a href="${escapeAttr(href)}"${titleAttr}>${text}</a>`
  })

  html = html
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')

  return html
}

function renderParagraph(lines: string[]): string {
  return `<p>${renderInlineMarkdown(lines.join(' '))}</p>`
}

function renderList(lines: string[], ordered: boolean): string {
  const tag = ordered ? 'ol' : 'ul'
  const items = lines.map(line => {
    const text = ordered
      ? line.replace(/^\d+\.\s+/, '')
      : line.replace(/^[-*]\s+/, '')
    return `<li>${renderInlineMarkdown(text)}</li>`
  })
  return `<${tag}>${items.join('')}</${tag}>`
}

function renderTable(lines: string[]): string | null {
  if (lines.length < 2 || !/^\|?[\s:-]+\|[\s|:-]+$/.test(lines[1].trim())) return null

  const parseRow = (line: string) => line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map(cell => cell.trim())

  const header = parseRow(lines[0])
  const bodyRows = lines.slice(2).map(parseRow)

  return [
    '<table>',
    '<thead><tr>',
    ...header.map(cell => `<th>${renderInlineMarkdown(cell)}</th>`),
    '</tr></thead>',
    '<tbody>',
    ...bodyRows.map(row => `<tr>${row.map(cell => `<td>${renderInlineMarkdown(cell)}</td>`).join('')}</tr>`),
    '</tbody>',
    '</table>',
  ].join('')
}

function parseCodeFenceInfo(info: string): CodeFenceInfo {
  const source = info.trim()
  if (!source) return { language: '', label: 'Code' }

  const labelMatch = source.match(/\b(?:label|title)=["']([^"']+)["']/)
  const language = source.split(/\s+/)[0] ?? ''
  const inlineLabel = source
    .replace(language, '')
    .replace(/\b(?:label|title)=["'][^"']+["']/, '')
    .trim()

  return {
    language,
    label: labelMatch?.[1] ?? inlineLabel ?? language,
  }
}

export function renderMarkdown(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const blocks: string[] = []
  let paragraph: string[] = []
  let list: string[] = []
  let orderedList = false
  let table: string[] = []
  let quote: string[] = []
  let code: string[] = []
  let inCode = false
  let codeInfo: CodeFenceInfo = { language: '', label: 'Code' }

  const flushParagraph = () => {
    if (!paragraph.length) return
    blocks.push(renderParagraph(paragraph))
    paragraph = []
  }

  const flushList = () => {
    if (!list.length) return
    blocks.push(renderList(list, orderedList))
    list = []
  }

  const flushQuote = () => {
    if (!quote.length) return
    blocks.push(`<blockquote>${renderParagraph(quote)}</blockquote>`)
    quote = []
  }

  const flushTable = () => {
    if (!table.length) return
    const rendered = renderTable(table)
    if (rendered) blocks.push(rendered)
    else table.forEach(line => blocks.push(renderParagraph([line])))
    table = []
  }

  const flushCode = () => {
    const langClass = codeInfo.language ? ` class="language-${escapeAttr(codeInfo.language)}"` : ''
    const label = codeInfo.label || codeInfo.language || 'Code'
    blocks.push([
      '<div class="doc-code-block">',
      '<div class="doc-code-header">',
      `<span class="doc-code-type">${escapeHtml(label)}</span>`,
      '<button class="doc-code-copy" type="button" data-copy-code aria-label="Copy code"><i class="fa-regular fa-copy" aria-hidden="true"></i><span data-copy-label>Copy</span></button>',
      '</div>',
      `<pre><code${langClass}>${escapeHtml(code.join('\n'))}</code></pre>`,
      '</div>',
    ].join(''))
    code = []
    codeInfo = { language: '', label: 'Code' }
  }

  const flushAll = () => {
    flushParagraph()
    flushList()
    flushQuote()
    flushTable()
  }

  for (const line of lines) {
    const trimmed = line.trim()

    if (trimmed.startsWith('```')) {
      if (inCode) {
        flushCode()
        inCode = false
      } else {
        flushAll()
        inCode = true
        codeInfo = parseCodeFenceInfo(trimmed.slice(3))
      }
      continue
    }

    if (inCode) {
      code.push(line)
      continue
    }

    if (!trimmed) {
      flushAll()
      continue
    }

    if (/^#{1,4}\s+/.test(trimmed)) {
      flushAll()
      const level = trimmed.match(/^#+/)![0].length
      const text = trimmed.replace(/^#{1,4}\s+/, '')
      blocks.push(`<h${level}>${renderInlineMarkdown(text)}</h${level}>`)
      continue
    }

    if (/^---+$/.test(trimmed)) {
      flushAll()
      blocks.push('<hr>')
      continue
    }

    if (trimmed.startsWith('> ')) {
      flushParagraph()
      flushList()
      flushTable()
      quote.push(trimmed.replace(/^>\s?/, ''))
      continue
    }

    if (/^[-*]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      flushParagraph()
      flushQuote()
      flushTable()
      const isOrdered = /^\d+\.\s+/.test(trimmed)
      if (list.length && orderedList !== isOrdered) flushList()
      orderedList = isOrdered
      list.push(trimmed)
      continue
    }

    if (trimmed.includes('|')) {
      flushParagraph()
      flushList()
      flushQuote()
      table.push(trimmed)
      continue
    }

    flushList()
    flushQuote()
    flushTable()
    paragraph.push(trimmed)
  }

  if (inCode) flushCode()
  flushAll()

  return blocks.join('\n')
}

function parseLocalizedMarkdownBody(markdown: string): LocalizedString {
  const linesByLang: Record<DocumentLanguage, string[]> = {
    en: [],
    zh: [],
  }
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  let activeLang: DocumentLanguage | null = null
  let hasLocalizedBlocks = false
  let inCode = false

  lines.forEach(line => {
    const trimmed = line.trim()

    if (trimmed.startsWith('```')) {
      inCode = !inCode
    }

    if (!inCode) {
      const startMatch = trimmed.match(LANG_BLOCK_START_RE)
      if (startMatch) {
        activeLang = startMatch[1].toLowerCase() as DocumentLanguage
        hasLocalizedBlocks = true
        return
      }

      if (activeLang && LANG_BLOCK_END_RE.test(trimmed)) {
        activeLang = null
        return
      }
    }

    if (activeLang) {
      linesByLang[activeLang].push(line)
      return
    }

    DOCUMENT_LANGS.forEach(lang => linesByLang[lang].push(line))
  })

  if (!hasLocalizedBlocks) return markdown

  const rawContent = {
    en: linesByLang.en.join('\n').trim(),
    zh: linesByLang.zh.join('\n').trim(),
  }

  return {
    en: rawContent.en || rawContent.zh,
    zh: rawContent.zh || rawContent.en,
  }
}

function renderLocalizedMarkdown(markdown: LocalizedString): LocalizedString {
  if (typeof markdown === 'string') return renderMarkdown(markdown)
  return {
    en: renderMarkdown(markdown.en),
    zh: renderMarkdown(markdown.zh),
  }
}

export function parseMarkdownDocument(raw: string, options: IDocumentParseOptions = {}): IDocumentData {
  const { frontmatter, body } = parseFrontmatter(raw)
  const rawContent = parseLocalizedMarkdownBody(body)
  return normaliseDocument(frontmatter, renderLocalizedMarkdown(rawContent), rawContent, options)
}

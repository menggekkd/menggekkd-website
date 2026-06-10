import type { LocalizedString } from './i18n.ts'
import type {
  DocumentSEOType,
  IDocumentData,
  IDocumentMeta,
  IDocumentMetaItem,
  IDocumentParseOptions,
} from './documentTypes.ts'

interface FrontmatterResult {
  frontmatter: Record<string, unknown>
  body: string
}

const FRONTMATTER_RE = /^---\s*\n([\s\S]*?)\n---\s*\n?/

export function parseFrontmatter(raw: string): FrontmatterResult {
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

export function normaliseDocument(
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

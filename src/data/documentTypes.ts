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

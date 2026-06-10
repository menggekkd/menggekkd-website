export const KNOWN_SECTIONS = ['docs', 'blog', 'wiki', 'lab', 'projects'] as const
export const DOCS_BASE_PATH = '/docs'

export type DocsSection = typeof KNOWN_SECTIONS[number]

export type DocsRoute =
  | { kind: 'home'; section: ''; slug: '' }
  | { kind: 'search'; section: ''; slug: '' }
  | { kind: 'section'; section: DocsSection; slug: '' }
  | { kind: 'document'; section: string; slug: string }

export function isKnownSection(value: string): value is DocsSection {
  return (KNOWN_SECTIONS as readonly string[]).includes(value)
}

export function parseDocsRoute(pathname: string): DocsRoute {
  const normalized = pathname.replace(/\/$/, '') || '/'
  const rawSegments = normalized.split('/').filter(Boolean)
  const segments = rawSegments[0] === DOCS_BASE_PATH.slice(1)
    ? rawSegments.slice(1)
    : rawSegments

  if (segments.length === 0) return { kind: 'home', section: '', slug: '' }
  if (segments.length === 1 && segments[0] === 'search') return { kind: 'search', section: '', slug: '' }
  if (segments.length === 1 && isKnownSection(segments[0])) return { kind: 'section', section: segments[0], slug: '' }
  if (segments.length === 1) return { kind: 'document', section: '', slug: segments[0] }

  return { kind: 'document', section: segments[0], slug: segments.slice(1).join('/') }
}

export function buildDocsPath(path = ''): string {
  const cleanPath = path.replace(/^\/+|\/+$/g, '')
  return cleanPath ? `${DOCS_BASE_PATH}/${cleanPath}` : DOCS_BASE_PATH
}

export function buildDocsSectionHref(section: string): string {
  return buildDocsPath(section)
}

export function buildDocsDocumentHref(section: string, slug: string): string {
  return buildDocsPath(section === 'docs' ? slug : `${section}/${slug}`)
}

# Docs Portal React Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate the docs portal from one large imperative string-render SPA toward tested React components while preserving docs URLs, docs build output, and the existing document-page bridge.

**Architecture:** Keep `docs/index.html`, `vite.docs.config.ts`, `docs-public`, and `dist-docs` unchanged. Start by extracting pure routing/search/section-model logic from `src/docs/main.ts`, then introduce React components for home, search, section listing, timeline, and document routing behind the same entrypoint. Keep `initDocumentPage()` as the document compatibility seam until the document route is explicitly migrated.

**Tech Stack:** TypeScript, React 19, Vite docs build, Vitest/jsdom, existing `src/styles/document.css` classes.

---

## Baseline And Compatibility

**Current entry:** `docs/index.html` loads `/src/docs/main.ts`.

**Build seam to preserve:**

```bash
npm run build:docs
```

Expected: `dist-docs/docs/index.html` is built and copied to `dist-docs/index.html`.

**URL patterns to preserve:**

- `/`
- `/docs`
- `/blog`
- `/wiki`
- `/lab`
- `/projects`
- `/search?q={query}`
- `/search?q={query}&section={section}`
- `/{slug}`
- `/{section}/{slug}` where slug may contain multiple path segments

**Behavior seams to preserve:**

- `mountHeader()` and `mountFooter()` still mount docs chrome.
- `fixNavLinks()` behavior still rewrites header/footer/nav overlay root-relative links to `https://menggekkd.me/...` on docs domain.
- Listing/search pages still rerender on `language-changed`.
- Document pages still call `setLang(lang)` and rerender through `initDocumentPage(data, { section })` on `language-changed`.
- Recent docs home links keep the existing rule: docs-section items link to `/${slug}`, non-docs items link to `/${section}/${slug}`.
- Do not rename existing keys in `src/docs/i18n.ts` during this migration.

---

## Task 1: Extract Docs Route Parsing

**Files:**

- Create: `src/docs/routing.ts`
- Create: `src/docs/routing.test.ts`
- Modify: `src/docs/main.ts`

- [x] Write failing route parsing tests:

```ts
import { describe, expect, it } from 'vitest'
import { parseDocsRoute } from './routing.ts'

describe('parseDocsRoute', () => {
  it('parses the docs homepage', () => {
    expect(parseDocsRoute('/')).toEqual({ kind: 'home', section: '', slug: '' })
    expect(parseDocsRoute('')).toEqual({ kind: 'home', section: '', slug: '' })
  })

  it('parses section listing routes', () => {
    expect(parseDocsRoute('/docs')).toEqual({ kind: 'section', section: 'docs', slug: '' })
    expect(parseDocsRoute('/blog/')).toEqual({ kind: 'section', section: 'blog', slug: '' })
  })

  it('parses the search route separately from document slugs', () => {
    expect(parseDocsRoute('/search')).toEqual({ kind: 'search', section: '', slug: '' })
  })

  it('parses backward-compatible one-segment document routes', () => {
    expect(parseDocsRoute('/getting-started')).toEqual({ kind: 'document', section: '', slug: 'getting-started' })
  })

  it('parses section-aware document routes with nested slugs', () => {
    expect(parseDocsRoute('/blog/2026/week-01')).toEqual({ kind: 'document', section: 'blog', slug: '2026/week-01' })
  })

  it('treats unknown first segments as document slugs when more path remains', () => {
    expect(parseDocsRoute('/unknown/path')).toEqual({ kind: 'document', section: 'unknown', slug: 'path' })
  })
})
```

- [x] Run the test and verify RED:

```bash
npm test -- src/docs/routing.test.ts
```

Expected: fails because `src/docs/routing.ts` does not exist.

- [x] Create `src/docs/routing.ts` with a pure parser:

```ts
export const KNOWN_SECTIONS = ['docs', 'blog', 'wiki', 'lab', 'projects'] as const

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
  const segments = normalized.split('/').filter(Boolean)

  if (segments.length === 0) return { kind: 'home', section: '', slug: '' }
  if (segments.length === 1 && segments[0] === 'search') return { kind: 'search', section: '', slug: '' }
  if (segments.length === 1 && isKnownSection(segments[0])) return { kind: 'section', section: segments[0], slug: '' }
  if (segments.length === 1) return { kind: 'document', section: '', slug: segments[0] }

  return { kind: 'document', section: segments[0], slug: segments.slice(1).join('/') }
}
```

- [x] Replace the route parsing block in `src/docs/main.ts`:

```ts
const route = parseDocsRoute(window.location.pathname)
const section = route.section
const slug = route.slug
```

Use `route.kind === 'search'` instead of `segments[0] === 'search'`. Use `route.kind === 'section'` for the section-listing branch. Keep all existing rendering and DOM assignment intact.

- [x] Run verification:

```bash
npx tsc --noEmit
npm test -- src/docs/routing.test.ts
npm run build:docs
```

Expected: all pass.

- [x] Commit:

```bash
git add src/docs/routing.ts src/docs/routing.test.ts src/docs/main.ts
git commit -m "Extract docs route parsing"
```

---

## Task 2: Extract Search Model Logic

**Files:**

- Create: `src/docs/search.ts`
- Create: `src/docs/search.test.ts`
- Modify: `src/docs/main.ts`

- [x] Write failing tests for `searchDocs()`, `getSearchSectionCounts()`, and `buildSearchHref()`.

- [x] Preserve current matching behavior: query matches title, slug, or summary; section filter excludes other sections.

- [x] Replace the inline search helper in `src/docs/main.ts` with the extracted pure functions.

- [x] Run:

```bash
npx tsc --noEmit
npm test -- src/docs/search.test.ts src/docs/routing.test.ts
npm run build:docs
```

- [x] Commit with message `Extract docs search model`.

---

## Task 3: Extract Section Models

**Files:**

- Create: `src/docs/sectionModels.ts`
- Create: `src/docs/sectionModels.test.ts`
- Modify: `src/docs/main.ts`

- [x] Extract docs folder grouping, blog folder grouping, blog year grouping, wiki folder grouping, lab status inference, projects sorting, and home recent-doc link building into pure helpers.

- [x] Add tests for root-folder assignment, uncategorized docs, blog descending date/year grouping, lab badge/status mapping, projects descending sort, and docs-section recent link compatibility.

- [x] Keep DOM string renderers in `src/docs/main.ts` for this task; only replace their inline data shaping.

- [x] Run:

```bash
npx tsc --noEmit
npm test -- src/docs/sectionModels.test.ts src/docs/search.test.ts src/docs/routing.test.ts
npm run build:docs
```

- [x] Commit with message `Extract docs section models`.

---

## Task 4: Introduce React Home Page Island

**Files:**

- Create: `src/docs/react/HomePage.tsx`
- Create: `src/docs/react/HomePage.test.tsx`
- Modify: `src/docs/main.ts`

- [ ] Move the homepage markup to `HomePage`.

- [ ] Preserve all existing CSS class names and href rules.

- [ ] Keep search Enter navigation behavior.

- [ ] Replace only the homepage branch in `src/docs/main.ts` with a React root render; do not migrate search or section pages yet.

- [ ] Run:

```bash
npx tsc --noEmit
npm test -- src/docs/react/HomePage.test.tsx src/docs/sectionModels.test.ts src/docs/routing.test.ts
npm run build:docs
```

- [ ] Commit with message `Render docs home with React island`.

---

## Task 5: Introduce React Search Page Island

**Files:**

- Create: `src/docs/react/SearchPage.tsx`
- Create: `src/docs/react/SearchPage.test.tsx`
- Modify: `src/docs/main.ts`

- [ ] Move the search page markup and filter/search/clear navigation handlers to React.

- [ ] Preserve query string generation and no-query/no-results states.

- [ ] Replace only the search branch in `src/docs/main.ts`.

- [ ] Run:

```bash
npx tsc --noEmit
npm test -- src/docs/react/SearchPage.test.tsx src/docs/search.test.ts src/docs/routing.test.ts
npm run build:docs
```

- [ ] Commit with message `Render docs search with React island`.

---

## Task 6: Introduce React Section Pages

**Files:**

- Create: `src/docs/react/SectionPage.tsx`
- Create: `src/docs/react/SectionPage.test.tsx`
- Create if needed: `src/docs/react/BlogTimeline.tsx`
- Modify: `src/docs/main.ts`

- [ ] Move docs/blog/wiki/lab/projects section markup to React components.

- [ ] Preserve existing class names, folder data attributes, timeline IDs, and search Enter navigation.

- [ ] Move blog timeline behavior into a React effect with cleanup.

- [ ] Replace the section-listing branch in `src/docs/main.ts`.

- [ ] Run:

```bash
npx tsc --noEmit
npm test -- src/docs/react/SectionPage.test.tsx src/docs/sectionModels.test.ts src/docs/routing.test.ts
npm run build:docs
```

- [ ] Commit with message `Render docs section pages with React islands`.

---

## Task 7: React Docs Bootstrap And Document Route Bridge

**Files:**

- Create: `src/docs/react/DocsApp.tsx`
- Create: `src/docs/react/DocsApp.test.tsx`
- Modify: `src/docs/main.ts`

- [ ] Make `src/docs/main.ts` a narrow bootstrap that initializes public content and renders `DocsApp` or invokes the existing `initDocumentPage()` bridge for document routes.

- [ ] Preserve language-change behavior for listing/search and document routes.

- [ ] Keep `initDocumentPage()` compatibility until a separate document-route migration explicitly removes it.

- [ ] Run:

```bash
npx tsc --noEmit
npm test -- src/docs/react/DocsApp.test.tsx src/components/DocumentPage.test.ts src/docs/routing.test.ts
npm run build:docs
```

- [ ] Commit with message `Add React docs app bootstrap`.

---

## Final Gates

Run after all tasks:

```bash
npm test
npm run build
npm run build:admin
npm run build:docs
```

Expected: all pass, with only known pre-existing public build asset warning if still present.

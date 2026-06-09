# React Architecture Completion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the migration from page-level TSX entries to a cleaner React-first component architecture while preserving the existing Vite MPA and current user-facing behavior.

**Architecture:** Keep public pages as Vite multi-page entries and React roots. Prefer React islands/components for reusable UI. Keep small imperative host seams only where the browser API or singleton lifecycle makes that safer, and cover each seam with tests.

**Tech Stack:** TypeScript, React 19, Vite 8, Vitest/jsdom, existing CSS modules under `src/styles`.

---

## Current Baseline

- Public page entries in `src/pages` are all `.tsx`.
- HTML entries no longer point at `/src/pages/*.ts`.
- Gallery, embeds, carousel, header, footer, navigation, back-to-top, 3D work-process section, and admin work-process preview have React islands.
- Remaining imperative code is concentrated in the `DocumentPage` compatibility seam, `DocumentTOC`, `Lightbox`, app chrome mount seams, and docs portal rendering.

## Acceptance Gates

Run these after each phase:

```bash
npx tsc --noEmit
npm test -- <phase-specific tests>
npm run build
```

Run these before final completion:

```bash
npm test
npm run build
npm run build:admin
npm run build:docs
```

Browser smoke targets:

- `/`
- `/about.html`
- `/portfolio.html`
- `/works/illustrations.html`
- `/works/videos.html`
- `/works/3d.html`
- `/document.html`
- `/privacy-policy.html`
- `/contact.html`

---

## Phase 1: Baseline And Plan

**Files:**

- Create: `docs/superpowers/plans/2026-06-09-react-architecture-completion.md`

- [ ] Confirm the worktree is clean:

```bash
git status --short --branch
```

Expected: branch status with no file changes, or only the plan file once this task starts.

- [ ] Confirm public page entries are TSX:

```bash
rg --files src/pages | sort
```

Expected: only `.tsx` files under `src/pages`.

- [ ] Confirm HTML page entries do not point at TS page modules:

```bash
rg 'src="/src/pages/.*\.ts"' -n *.html works/*.html
```

Expected: no matches.

## Phase 2: Retire Unused Legacy Factory Components

**Files:**

- Delete if unused by production code: `src/components/Button.ts`
- Delete if unused by production code: `src/components/ContactMethod.ts`
- Delete if unused by production code: `src/components/CoverBackground.ts`
- Delete if unused by production code: `src/components/Divider.ts`
- Delete if unused by production code: `src/components/HeroSection.ts`
- Delete if unused by production code: `src/components/PageShell.ts`
- Delete if unused by production code: `src/components/SocialLinks.ts`
- Delete if unused by production code: `src/components/TagGroup.ts`
- Modify: `src/components/index.ts`
- Modify: `src/components/README.md`

- [ ] Verify these factories are not imported by production code outside `src/components/index.ts` and docs:

```bash
rg "components/(Button|ContactMethod|CoverBackground|Divider|HeroSection|PageShell|SocialLinks|TagGroup)|from ['\"]./(Button|ContactMethod|CoverBackground|Divider|HeroSection|PageShell|SocialLinks|TagGroup)" -n src --glob '!components/index.ts' --glob '!components/README.md'
```

Expected: no production callers.

- [ ] Remove the unused factory exports from `src/components/index.ts`.

- [ ] Delete the unused factory files.

- [ ] Rewrite `src/components/README.md` so it documents the current React islands and mounted root seams instead of removed DOM factories.

- [ ] Run:

```bash
npx tsc --noEmit
npm test -- src/components/Header.test.tsx src/components/Footer.test.tsx src/components/MasonryGallery.test.tsx src/components/EmbedsGrid.test.tsx src/components/Carousel.test.tsx src/components/WorkProcessSectionIsland.test.tsx
npm run build
```

Expected: all pass.

## Phase 3: Remove Unused React Mount Wrappers Where Pages Use Islands Directly

**Files:**

- Delete if unused by production code: `src/components/Carousel.ts`
- Delete if unused by production code: `src/components/Carousel.test.tsx`
- Delete if unused by production code: `src/components/EmbedsGrid.ts`
- Delete if unused by production code: `src/components/EmbedsGrid.test.tsx`
- Delete if unused by production code: `src/components/MasonryGallery.ts`
- Delete if unused by production code: `src/components/MasonryGallery.test.tsx`
- Modify: `src/components/index.ts`
- Modify: `src/components/README.md`

- [ ] Verify wrappers are not imported by production code:

```bash
rg "mountCarousel|mountEmbedsGrid|mountMasonryGallery" -n src --glob '!**/*.test.*' --glob '!components/index.ts' --glob '!components/README.md'
```

Expected: no production callers.

- [ ] Delete wrapper files and wrapper-only tests after confirming there are direct island tests covering the behavior.

- [ ] If island behavior lacks direct tests, move the wrapper test assertions to island tests before deleting wrapper tests.

- [x] Run:

```bash
npx tsc --noEmit
npm test -- src/components/MasonryGalleryIsland.test.tsx src/components/EmbedsGridIsland.test.tsx src/components/CarouselIsland.test.tsx
npm run build
```

Expected: all pass. If direct island tests do not exist, create them as part of this phase.

## Phase 4: Document Renderer Boundary

**Files:**

- Modify or create: `src/components/DocumentPageIsland.tsx`
- Modify: `src/components/DocumentPage.ts`
- Modify: `src/components/DocumentPage.test.ts`
- Modify as needed: `src/pages/document.tsx`
- Modify as needed: `src/pages/privacy-policy.tsx`
- Leave intact unless explicitly migrated: `src/docs/main.ts`

- [x] Keep `initDocumentPage(data, options)` working for `src/docs/main.ts`.

- [x] Extract renderable document shell into a React island or keep the existing renderer behind `renderDocumentPageContent()` if replacing it would expand scope too far.

- [x] Preserve generated markdown HTML insertion in a bounded container and keep `setupCodeBlockCopy()` behavior.

- [x] Preserve `DocumentTOC` lifecycle cleanup.

- [x] Run:

```bash
npx tsc --noEmit
npm test -- src/components/DocumentPage.test.ts src/site/react/useLang.test.tsx src/shared/content/publicContent.test.ts
npm run build
npm run build:docs
```

Expected: all pass.

Completed in `908d807 Render document pages with React island`.

## Phase 5: Lightbox Lifecycle Hardening

**Files:**

- Modify: `src/components/Lightbox.ts`
- Create or modify: `src/components/Lightbox.test.ts`
- Modify callers only if needed: `src/components/MasonryGalleryIsland.tsx`, `src/components/CarouselIsland.tsx`, `src/components/WorkProcessSectionIsland.tsx`

- [x] Add tests for open, close, navigation, language update, scroll lock restore, and repeated open/close without duplicate listeners.

- [x] Keep the singleton public API `openLightbox(id, artworks)`.

- [x] Add a cleanup/reset test helper only for tests if needed.

- [x] Run:

```bash
npx tsc --noEmit
npm test -- src/components/Lightbox.test.ts src/components/MasonryGallery.test.tsx src/components/Carousel.test.tsx src/components/WorkProcessSectionIsland.test.tsx
npm run build
```

Expected: all pass.

Completed in `b797779 Harden lightbox lifecycle`.

## Phase 6: Docs Portal Follow-Up

**Files:**

- Inspect: `src/docs/main.ts`
- Create if migrating: `src/docs/react/*`
- Modify: `vite.docs.config.ts` only if entry boundaries change.

- [x] Decide whether `src/docs/main.ts` should remain imperative for now or be migrated to React.

- [ ] If migrating, split docs portal into small React islands for section listing, search, filters, and document view.

- [x] Preserve `initDocumentPage()` compatibility until docs portal no longer imports it.

- [ ] Run:

```bash
npx tsc --noEmit
npm run build:docs
```

Expected: docs build passes and docs browser smoke has no console errors.

Decision: keep `src/docs/main.ts` imperative in this completion pass. The docs portal remains an 800-line section/search/listing SPA with string-rendered home, search results, section layouts, folder sidebars, and blog timeline behavior. The document-view path is already covered by the React-backed `initDocumentPage()` compatibility seam from Phase 4, so converting the entire docs portal now would be a new high-risk slice rather than a cleanup follow-up. A future docs migration should follow `docs/react-migration-plan.md`: preserve `docs/index.html`, `vite.docs.config.ts`, and `dist-docs`, then split home, section listing, search/filter chips, folder sidebar, timeline, and document view into small React islands with visual parity coverage.

## Phase 7: Admin Work Process Preview

**Files:**

- Modify: `src/admin/react/WorkProcessManagerIsland.tsx`
- Modify: `src/admin/components/WorkProcessManager.test.ts`
- Modify: `src/data/work-process.ts`
- Modify: `src/components/index.ts`
- Modify: `src/components/README.md`
- Delete: `src/components/WorkProcessView.ts`

- [x] Replace the admin modal preview's manual DOM creation and `new WorkProcessView()` call with `WorkProcessViewIsland`.

- [x] Keep the existing admin modal save/export/edit behavior unchanged.

- [x] Move shared work-process layer typing away from the retired component file.

- [x] Remove stale barrel exports and component docs for the imperative widget.

- [x] Delete `src/components/WorkProcessView.ts` after confirming no production imports remain.

- [x] Run:

```bash
npx tsc --noEmit
npm test -- src/admin/components/WorkProcessManager.test.ts src/components/WorkProcessViewIsland.test.tsx src/components/WorkProcessSectionIsland.test.tsx
npm run build:admin
```

Expected: all pass.

---

## Execution Order

1. Phase 1: baseline and plan.
2. Phase 2: unused legacy factory cleanup.
3. Phase 3: unused mount wrapper cleanup.
4. Phase 4: document renderer boundary.
5. Phase 5: lightbox lifecycle hardening.
6. Phase 6: docs portal follow-up.
7. Phase 7: admin work-process preview.

Stop after any phase that fails verification, diagnose the root cause, and do not proceed until the phase gate is green.

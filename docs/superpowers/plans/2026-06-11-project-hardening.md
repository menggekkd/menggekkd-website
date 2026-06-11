# Project Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Harden the existing portfolio/admin/docs/Worker project with repeatable verification, cleaner deployment boundaries, safer auth/Markdown handling, faster asset loading, and clearer operational docs.

**Architecture:** Keep the current Vite MPA and active `worker/` architecture. Add small focused helpers and scripts at existing boundaries instead of reorganizing the app. Do not create a new branch or worktree.

**Tech Stack:** Vite, React, TypeScript, Vitest, Cloudflare Workers/Wrangler, D1, R2, KV, DOMPurify/marked, GitHub Actions.

---

### Task 1: Verification Scripts And CI

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `.github/workflows/ci.yml`

- [ ] Add deterministic npm scripts: `typecheck`, `worker:typecheck`, `worker:dry-run`, `security:audit`, and `verify`.
- [ ] Add `wrangler` and local Font Awesome package dependencies so CI/builds do not depend on transient `npx` downloads or runtime CSS CDNs.
- [ ] Add GitHub Actions workflow using `npm ci`, `npm run verify`, and no deployment secrets.
- [ ] Verify with `npm run verify`.

### Task 2: Legacy Worker Cleanup

**Files:**
- Delete: `workers/README.md`
- Delete: `workers/wrangler.toml`
- Delete: `workers/api/auth.ts`
- Delete: `workers/api/handlers/*.ts`
- Delete: `workers/api/http.ts`
- Delete: `workers/api/index.ts`
- Delete: `workers/api/index.test.ts`
- Delete: `workers/api/types.ts`
- Modify: `docs/refactor-handoff.md`

- [ ] Remove the legacy `workers/` implementation and regression test.
- [ ] Update handoff notes so only `worker/` is described as deployable.
- [ ] Verify no imports or scripts reference `workers/`.
- [ ] Run `npm test` to ensure the active test suite still passes.

### Task 3: SEO And Static Metadata

**Files:**
- Modify: `vite.config.ts`
- Modify: `works/illustrations.html`
- Modify: `works/3d.html`
- Modify: `works/videos.html`
- Test: `src/site/build-contract.test.ts`

- [ ] Add a focused build-contract test that ensures sitemap routes are unique and works pages include social crawler metadata.
- [ ] Adjust sitemap config so generated routes are not duplicated.
- [ ] Add OG/Twitter defaults to works page HTML entrypoints.
- [ ] Run the focused build-contract test and `npm run build`.

### Task 4: Admin Auth Consistency And Rate Limiting

**Files:**
- Modify: `src/shared/api/config.ts`
- Modify: `src/shared/api/authToken.ts`
- Modify: `src/shared/content/contentBridge.ts`
- Modify: `worker/src/constants.ts`
- Modify: `worker/src/handlers/auth.ts`
- Test: `src/admin/utils/api-auth.test.ts`
- Test: `worker/index.test.ts`

- [ ] Add failing tests for consistent cookie clearing and repeated failed login throttling.
- [ ] Make browser auth helpers use the same marker cookie name everywhere.
- [ ] Add a small Worker-side failed-login rate limiter backed by existing KV.
- [ ] Run focused auth tests, then `npm test`.

### Task 5: Markdown Preview Consistency

**Files:**
- Modify: `src/admin/react/MarkdownEditorIsland.tsx`
- Test: `src/admin/react/MarkdownEditorIsland.test.tsx`

- [ ] Add a failing test showing admin Markdown preview sanitizes unsafe HTML and renders the same Markdown features as the document renderer.
- [ ] Replace the regex preview renderer with `markdownToHtml`.
- [ ] Run focused Markdown editor tests, then `npm test`.

### Task 6: Asset Loading Improvements

**Files:**
- Modify: `src/style.css`
- Modify: `src/components/MasonryGalleryIsland.tsx`
- Modify: `src/components/CarouselIsland.tsx`
- Create: `src/utils/artworkAssets.ts`
- Test: `src/utils/artworkAssets.test.ts`
- Create: `scripts/generate-artwork-thumbnails.mjs`
- Create: generated `public/artworks-thumbs/**/*.webp`
- Create or modify: compressed font files under `public/fonts/`

- [ ] Add failing tests for deriving thumbnail URLs from public artwork URLs.
- [ ] Add thumbnail URL helper and use it in masonry grid images.
- [ ] Keep carousel on full images but set the first slide eager/high-priority and later slides lazy.
- [ ] Move Font Awesome CSS to the npm package import.
- [ ] Generate artwork thumbnails and compressed font assets using local tools available in the workspace.
- [ ] Run focused asset tests and `npm run build`.

### Task 7: D1 Migration Workflow

**Files:**
- Create: `worker/migrations/0001_initial.sql`
- Modify: `worker/schema.sql`
- Create: `scripts/d1-migrate.mjs`
- Modify: `package.json`

- [ ] Add migration scripts for local and remote D1 apply commands.
- [ ] Move current schema into an initial migration while keeping `schema.sql` as the canonical bootstrap mirror.
- [ ] Add npm scripts for local and remote migration application.
- [ ] Verify migration commands can print help/plan safely without mutating remote state.

### Task 8: Visual Parity Baseline Strategy

**Files:**
- Modify: `docs/visual-parity.md`
- Modify: `scripts/visual-parity.mjs`
- Test: existing visual script smoke through command output

- [ ] Document when to run baseline vs compare, where artifacts live, and why compare fails if baselines are missing.
- [ ] Make missing-baseline output explicitly instruct the user to run `npm run visual:baseline` before compare.
- [ ] Verify `npm run visual:compare` still fails clearly when no baseline exists.

### Task 9: Final Verification

**Files:**
- Inspect all changed files.

- [ ] Run `npm run verify`.
- [ ] Run `npm run build`.
- [ ] Run `git status --short`.
- [ ] Review the diff for accidental generated or unrelated changes.


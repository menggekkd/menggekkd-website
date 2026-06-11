# Maintainability Simplification Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorganize the project so a less technical maintainer can find public site code, understand safe edit paths, and run reliable checks without changing the existing `/admin/` product design.

**Architecture:** Public-site-only pages, components, runtime helpers, and CSS move under `src/site/`. Admin, docs, shared contracts, static data, source content, and the Cloudflare Worker stay in their existing boundaries. Documentation and npm scripts provide the new maintenance workflow.

**Tech Stack:** Vite 8 multi-page app, TypeScript, React 19, Vitest/jsdom, Playwright, Cloudflare Wrangler, existing Cloudflare Worker.

---

## File Structure

- `src/site/pages/`: home and public page entries. Move `src/main.tsx` here as `home.tsx`, and move all files from `src/pages/`.
- `src/site/components/`: public UI islands, public mount seams, document rendering, lightbox, and component tests. Move all files from `src/components/`.
- `src/site/runtime/`: public React runtime helpers. Move all files from `src/site/react/`.
- `src/site/styles/`: public CSS. Move `src/style.css` here as `global.css`, and move all files from `src/styles/`.
- `src/admin/`: keep existing admin source in place. Update imports that reference moved public lightbox/work-process styles or public component helpers.
- `src/docs/`: keep docs app source in place. Update imports that reference moved public styles/components/runtime helpers.
- `docs/maintenance/`: create maintainer-facing documentation.
- `scripts/smoke-local.mjs`: create a local browser smoke check for Vite plus Wrangler dev.
- `package.json`: add the simplified check/live/smoke script ladder.

---

### Task 1: Commit The Implementation Plan

**Files:**
- Create: `docs/superpowers/plans/2026-06-11-maintainability-simplification.md`

- [ ] **Step 1: Verify the plan has no placeholders**

Run:

```bash
rg -n "TB[D]|TO[D]O|PLACEHOLDE[R]|FIXM[E]|\\?\\?" docs/superpowers/plans/2026-06-11-maintainability-simplification.md
```

Expected: no matches and exit code `1`.

- [ ] **Step 2: Commit the plan**

Run:

```bash
git add docs/superpowers/plans/2026-06-11-maintainability-simplification.md
git commit -m "docs: add maintainability simplification plan"
```

Expected: commit succeeds with only the plan file staged.

---

### Task 2: Move Public Runtime Helpers To `src/site/runtime`

**Files:**
- Move: `src/site/react/*` to `src/site/runtime/*`
- Modify imports in: `src/main.tsx`, `src/pages/*.tsx`, `src/components/*Island.tsx`, `src/docs/react/DocsApp.tsx`
- Modify mocks in: `src/pages/documentEntries.test.tsx`
- Modify docs references in: `docs/refactor-handoff.md`

- [ ] **Step 1: Move runtime files**

Run:

```bash
mkdir -p src/site/runtime
git mv src/site/react/index.ts src/site/runtime/index.ts
git mv src/site/react/mountPublicPage.tsx src/site/runtime/mountPublicPage.tsx
git mv src/site/react/mountPublicPage.test.tsx src/site/runtime/mountPublicPage.test.tsx
git mv src/site/react/seo.tsx src/site/runtime/seo.tsx
git mv src/site/react/seo.test.tsx src/site/runtime/seo.test.tsx
git mv src/site/react/useLang.ts src/site/runtime/useLang.ts
git mv src/site/react/useLang.test.tsx src/site/runtime/useLang.test.tsx
git mv src/site/react/usePublicContentVersion.ts src/site/runtime/usePublicContentVersion.ts
rmdir src/site/react
```

Expected: `src/site/react` no longer exists.

- [ ] **Step 2: Rewrite source imports**

Run:

```bash
perl -pi -e "s#site/react#site/runtime#g" src/main.tsx src/pages/*.tsx src/pages/*.test.tsx src/components/*.tsx src/docs/react/*.tsx docs/refactor-handoff.md
```

Expected: source imports no longer contain `site/react`.

- [ ] **Step 3: Verify no old runtime references remain**

Run:

```bash
rg -n "site/react|src/site/react" src docs/refactor-handoff.md
```

Expected: no matches and exit code `1`.

- [ ] **Step 4: Run focused runtime tests**

Run:

```bash
npx vitest run src/site/runtime/mountPublicPage.test.tsx src/site/runtime/useLang.test.tsx src/site/runtime/seo.test.tsx src/docs/react/DocsApp.test.tsx src/pages/documentEntries.test.tsx
```

Expected: all listed tests pass.

- [ ] **Step 5: Commit runtime move**

Run:

```bash
git add src/site/runtime src/main.tsx src/pages src/components src/docs/react docs/refactor-handoff.md
git add -u src/site/react
git commit -m "refactor: move public runtime helpers"
```

Expected: commit contains only runtime moves and import updates.

---

### Task 3: Move Public Components To `src/site/components`

**Files:**
- Move: `src/components/*` and `src/components/lightbox/*` to `src/site/components/*`
- Modify imports in: `src/main.tsx`, `src/pages/*.tsx`, `src/docs/main.ts`, `src/docs/react/DocsApp.tsx`, `src/admin/react/artwork-manager/ArtworkEditorModal.tsx`, `src/admin/react/image-manager/helpers.ts`, `src/admin/react/work-process-manager/*`
- Modify mocks in: `src/pages/documentEntries.test.tsx`
- Modify docs references in: `src/content/documents/document-template.md`, `docs/refactor-handoff.md`

- [ ] **Step 1: Move component files**

Run:

```bash
mkdir -p src/site/components
git mv src/components/lightbox src/site/components/lightbox
git mv src/components/* src/site/components/
git rm src/components/.gitkeep
rmdir src/components
```

Expected: `src/components` no longer exists and `src/site/components/lightbox` exists.

- [ ] **Step 2: Rewrite public page and docs imports**

Run:

```bash
perl -pi -e "s#\\.\\./components/#../site/components/#g" src/pages/*.tsx src/pages/*.test.tsx
perl -pi -e "s#\\.\\./components/#../site/components/#g" src/docs/main.ts
perl -pi -e "s#\\.\\./\\.\\./components/#../../site/components/#g" src/docs/react/*.tsx
```

Expected: current public page imports resolve from `src/pages` to `src/site/components`.

- [ ] **Step 3: Rewrite root home imports while home still lives at `src/main.tsx`**

Run:

```bash
perl -pi -e "s#'\\./components/#'./site/components/#g" src/main.tsx
```

Expected: `src/main.tsx` imports public components from `./site/components/`.

- [ ] **Step 4: Rewrite admin imports that intentionally reuse public helpers**

Run:

```bash
perl -pi -e "s#../../../components/#../../../site/components/#g" src/admin/react/artwork-manager/ArtworkEditorModal.tsx src/admin/react/image-manager/helpers.ts src/admin/react/work-process-manager/WorkProcessModal.tsx src/admin/react/work-process-manager/helpers.tsx
```

Expected: admin imports public lightbox/work-process helpers from `src/site/components`.

- [ ] **Step 5: Rewrite documentation references**

Run:

```bash
perl -pi -e "s#src/components#src/site/components#g" src/content/documents/document-template.md docs/refactor-handoff.md src/site/components/README.md
```

Expected: maintainer docs reference the new public component path.

- [ ] **Step 6: Verify no production references to the old component path remain**

Run:

```bash
rg -n "src/components|/src/components" src docs/refactor-handoff.md src/content/documents/document-template.md
rg -n "\\.\\./components/(Header|Footer|DocumentPage|DocumentPageIsland|MasonryGalleryIsland|EmbedsGridIsland|CarouselIsland|WorkProcessSectionIsland)" src/pages src/docs
rg -n "\\.\\./\\.\\./components/(DocumentPageIsland|Header|Footer)" src/docs
rg -n "../../../components/(Lightbox|WorkProcessViewIsland)" src/admin/react/artwork-manager src/admin/react/image-manager src/admin/react/work-process-manager
```

Expected: no matches except historical superpowers plans/specs if the search is widened beyond the listed paths.

- [ ] **Step 7: Run focused component and admin reuse tests**

Run:

```bash
npx vitest run src/site/components/Header.test.tsx src/site/components/Footer.test.tsx src/site/components/Lightbox.test.ts src/site/components/DocumentPage.test.ts src/site/components/WorkProcessViewIsland.test.tsx src/pages/documentEntries.test.tsx src/docs/react/DocsApp.test.tsx src/admin/react/AdminApp.test.tsx
```

Expected: all listed tests pass.

- [ ] **Step 8: Commit component move**

Run:

```bash
git add src/site/components src/main.tsx src/pages src/docs src/admin/react src/content/documents/document-template.md docs/refactor-handoff.md
git add -u src/components
git commit -m "refactor: move public components under site"
```

Expected: commit contains only component moves and import/doc reference updates.

---

### Task 4: Move Public Pages And Styles Under `src/site`

**Files:**
- Move: `src/main.tsx` to `src/site/pages/home.tsx`
- Move: `src/pages/*` to `src/site/pages/*`
- Move: `src/style.css` to `src/site/styles/global.css`
- Move: `src/styles/*` to `src/site/styles/*`
- Modify HTML script tags in: `index.html`, root public HTML files, `works/*.html`
- Modify style imports in: `src/site/pages/*.tsx`, `src/docs/main.ts`, `src/admin/admin.ts`
- Modify tests in: `src/site/pages/publicPageEntries.test.ts`, `src/site/build-contract.test.ts`
- Modify documentation references in: `src/content/documents/document-template.md`, `docs/refactor-handoff.md`, `docs/react-migration-plan.md`

- [ ] **Step 1: Move page and style files**

Run:

```bash
mkdir -p src/site/pages src/site/styles
git mv src/main.tsx src/site/pages/home.tsx
git mv src/pages/* src/site/pages/
git mv src/style.css src/site/styles/global.css
git mv src/styles/* src/site/styles/
rmdir src/pages
rmdir src/styles
```

Expected: all public page entries and public CSS live under `src/site/`.

- [ ] **Step 2: Update HTML entry script tags**

Run:

```bash
perl -pi -e "s#/src/main\\.tsx#/src/site/pages/home.tsx#g; s#/src/pages/#/src/site/pages/#g" index.html 404.html age-gate.html redirect.html document.html portfolio.html privacy-policy.html about.html contact.html works/*.html
```

Expected: all public HTML entries point to `/src/site/pages/*.tsx`.

- [ ] **Step 3: Update page imports after moving pages**

Run:

```bash
perl -pi -e "s#'\\.\\./style\\.css'#'../styles/global.css'#g; s#\"\\.\\./style\\.css\"#\"../styles/global.css\"#g; s#'\\.\\./styles/#'../styles/#g; s#\"\\.\\./styles/#\"../styles/#g; s#'\\.\\./components/#'../components/#g; s#\"\\.\\./components/#\"../components/#g; s#'\\.\\./site/runtime/#'../runtime/#g; s#\"\\.\\./site/runtime/#\"../runtime/#g; s#'\\.\\./site/components/#'../components/#g; s#\"\\.\\./site/components/#\"../components/#g; s#'\\.\\./data/#'../../data/#g; s#\"\\.\\./data/#\"../../data/#g; s#'\\.\\./utils/#'../../utils/#g; s#\"\\.\\./utils/#\"../../utils/#g; s#'\\.\\./content/#'../../content/#g; s#\"\\.\\./content/#\"../../content/#g; s#'\\.\\./shared/#'../../shared/#g; s#\"\\.\\./shared/#\"../../shared/#g; s#'\\.\\./assets/#'../../assets/#g; s#\"\\.\\./assets/#\"../../assets/#g" src/site/pages/*.tsx src/site/pages/*.ts
```

Expected: page imports resolve from `src/site/pages`.

- [ ] **Step 4: Update home entry imports**

Run:

```bash
perl -pi -e "s#'\\./style\\.css'#'../styles/global.css'#g; s#\"\\./style\\.css\"#\"../styles/global.css\"#g; s#'\\./site/components/#'../components/#g; s#\"\\./site/components/#\"../components/#g; s#'\\./data/#'../../data/#g; s#\"\\./data/#\"../../data/#g; s#'\\./site/runtime/#'../runtime/#g; s#\"\\./site/runtime/#\"../runtime/#g; s#'\\./utils/#'../../utils/#g; s#\"\\./utils/#\"../../utils/#g" src/site/pages/home.tsx
```

Expected: `src/site/pages/home.tsx` imports from `../components`, `../runtime`, `../styles`, `../../data`, and `../../utils`.

- [ ] **Step 5: Update docs and admin style imports**

Run:

```bash
perl -pi -e "s#'\\.\\./style\\.css'#'../site/styles/global.css'#g; s#'\\.\\./styles/#'../site/styles/#g" src/docs/main.ts src/admin/admin.ts
```

Expected: docs/admin import shared public CSS from `src/site/styles`.

- [ ] **Step 6: Update global CSS internal imports**

Run:

```bash
perl -pi -e "s#'\\./styles/#'./#g" src/site/styles/global.css
```

Expected: `src/site/styles/global.css` imports sibling CSS files from `./`.

- [ ] **Step 7: Update tests and docs references**

Run:

```bash
perl -pi -e "s#src/pages/#src/site/pages/#g; s#src/main\\.tsx#src/site/pages/home.tsx#g; s#src/styles#src/site/styles#g; s#src/style\\.css#src/site/styles/global.css#g" src/site/pages/publicPageEntries.test.ts src/site/build-contract.test.ts src/content/documents/document-template.md docs/refactor-handoff.md docs/react-migration-plan.md
```

Expected: tests and maintainer docs use new public page/style paths.

- [ ] **Step 8: Verify old public page/style references are gone**

Run:

```bash
rg -n "src/pages|src/main\\.tsx|src/styles|src/style\\.css|/src/pages/|/src/main\\.tsx" src index.html *.html works/*.html docs/refactor-handoff.md docs/react-migration-plan.md src/content/documents/document-template.md
```

Expected: no matches except intentionally historical references in older superpowers plan/spec files outside this search.

- [ ] **Step 9: Run focused build-contract and page-entry tests**

Run:

```bash
npx vitest run src/site/build-contract.test.ts src/site/pages/publicPageEntries.test.ts src/site/pages/documentEntries.test.tsx src/site/pages/ageGateDate.test.ts
```

Expected: all listed tests pass.

- [ ] **Step 10: Commit page/style move**

Run:

```bash
git add index.html 404.html age-gate.html redirect.html document.html portfolio.html privacy-policy.html about.html contact.html works src/site src/docs/main.ts src/admin/admin.ts src/content/documents/document-template.md docs/refactor-handoff.md docs/react-migration-plan.md
git add -u src/main.tsx src/pages src/style.css src/styles
git commit -m "refactor: group public site source"
```

Expected: commit contains page/style moves and related import/doc updates.

---

### Task 5: Add Maintainer Documentation

**Files:**
- Create: `README.md`
- Create: `docs/maintenance/README.md`
- Create: `docs/maintenance/architecture.md`
- Create: `docs/maintenance/recipes.md`
- Create: `docs/maintenance/checks.md`
- Create: `docs/maintenance/cloudflare-live-test.md`

- [ ] **Step 1: Create root README**

Write `README.md` with these sections:

```markdown
# MengGeKKD Website

This repository contains the public portfolio site, the existing `/admin/`
app, the docs portal, and the Cloudflare Worker API for MengGeKKD.

## Most Common Commands

| Command | Use it when |
| --- | --- |
| `npm run dev` | You want to preview the public site locally. |
| `npm run check` | You changed code or content and want a fast safety check. |
| `npm run check:build` | You are preparing a handoff or deployment. |
| `npm run check:full` | You want the strongest local verification gate. |
| `npm run live:worker` | You need the local Cloudflare Worker API. |
| `npm run live:site` | You need the local site on the documented smoke-test port. |
| `npm run smoke:local` | Vite and Wrangler are already running and you want browser smoke coverage. |

## Where Do I Change This?

| Change | Start here |
| --- | --- |
| Public page layout or text | `src/site/pages/` |
| Public site UI such as header, footer, gallery, carousel, lightbox | `src/site/components/` |
| Public site styling | `src/site/styles/` |
| Static artwork/document/content data | `src/data/` and `src/content/` |
| Existing admin app | `src/admin/` |
| Docs portal | `src/docs/` |
| Shared API contracts and browser API helpers | `src/shared/` |
| Cloudflare Worker API | `worker/` |

## Maintenance Guide

Start with `docs/maintenance/README.md`. It links to the architecture map,
common edit recipes, local checks, and Cloudflare live smoke workflow.
```

Expected: README gives a non-specialist maintainer a clear first entry point.

- [ ] **Step 2: Create maintenance landing page**

Write `docs/maintenance/README.md` with links to `architecture.md`,
`recipes.md`, `checks.md`, and `cloudflare-live-test.md`. Include a short rule:
change public content first, shared code second, admin/worker only when the task
explicitly needs it.

- [ ] **Step 3: Create architecture guide**

Write `docs/maintenance/architecture.md` describing:

- `src/site` as public website code;
- `src/admin` as the existing admin app that should not be redesigned during
  routine maintenance;
- `src/docs` as docs portal code;
- `src/shared` as contracts/API/content bridge;
- `src/data` and `src/content` as maintainer-friendly content sources;
- `worker` as the deployed API runtime;
- `public` as static assets served directly.

- [ ] **Step 4: Create recipes guide**

Write `docs/maintenance/recipes.md` with exact edit paths and checks for:

- editing public text;
- adding a public page;
- adding or updating artwork data;
- updating docs content;
- checking `/admin/` after a change;
- adding a new admin feature only when necessary.

- [ ] **Step 5: Create checks guide**

Write `docs/maintenance/checks.md` explaining:

- `npm run check` for daily work;
- `npm run check:build` for handoff;
- `npm run check:full` for release-level confidence;
- when to use visual parity commands;
- when local D1 state may need reset.

- [ ] **Step 6: Create Cloudflare live test guide**

Write `docs/maintenance/cloudflare-live-test.md` with this local workflow:

```bash
npm run live:worker
npm run live:site
npm run smoke:local
```

Document the required local URLs:

- site: `http://127.0.0.1:5174/`;
- Worker: `http://127.0.0.1:8787/`;
- admin: `http://127.0.0.1:5174/admin/`.

State that live testing reduces integration risk but does not replace code
review, content review, or visual review.

- [ ] **Step 7: Commit documentation**

Run:

```bash
git add README.md docs/maintenance
git commit -m "docs: add maintainer workflow guide"
```

Expected: commit contains only maintainer-facing docs.

---

### Task 6: Add Check And Local Smoke Scripts

**Files:**
- Modify: `package.json`
- Create: `scripts/smoke-local.mjs`

- [ ] **Step 1: Update npm scripts**

Modify `package.json` scripts so these entries exist:

```json
{
  "check": "npm run typecheck && npm run test",
  "check:build": "npm run build && npm run worker:typecheck",
  "check:full": "npm run test && npm run build && npm run worker:typecheck && npm run worker:dry-run && npm run security:audit",
  "live:site": "vite --host 127.0.0.1 --port 5174 --strictPort",
  "live:worker": "cd worker && wrangler dev --ip 127.0.0.1 --port 8787",
  "smoke:local": "node scripts/smoke-local.mjs",
  "verify": "npm run check:full"
}
```

Keep existing `dev`, `test`, `typecheck`, `build`, visual, asset, D1, preview,
worker, and audit scripts.

- [ ] **Step 2: Create local smoke script**

Create `scripts/smoke-local.mjs` with Playwright. It should:

- read `SITE_URL` from env or default to `http://127.0.0.1:5174`;
- read `WORKER_URL` from env or default to `http://127.0.0.1:8787`;
- visit `/`, `/portfolio`, `/works/illustrations`, `/docs/`, and `/admin/`;
- assert each page returns a non-error response;
- assert the admin page contains the local dev access button text or login UI text;
- call one Worker endpoint that is expected to exist locally and assert it is not a network failure.

Use concise console output so a maintainer can see which smoke step failed.

- [ ] **Step 3: Run package JSON parse check**

Run:

```bash
node -e "JSON.parse(require('fs').readFileSync('package.json', 'utf8')); console.log('package.json ok')"
```

Expected: prints `package.json ok`.

- [ ] **Step 4: Run script help-level smoke guard**

Run without live servers:

```bash
node scripts/smoke-local.mjs
```

Expected: fails clearly with a connection error that names the site or Worker URL. This confirms the script is runnable; full success requires `npm run live:worker` and `npm run live:site`.

- [ ] **Step 5: Commit scripts**

Run:

```bash
git add package.json scripts/smoke-local.mjs
git commit -m "chore: add maintainer check scripts"
```

Expected: commit contains script changes only.

---

### Task 7: Full Verification And Local Live Smoke

**Files:**
- No planned source changes unless verification exposes a defect.

- [ ] **Step 1: Run daily check**

Run:

```bash
npm run check
```

Expected: TypeScript and Vitest pass.

- [ ] **Step 2: Run handoff build check**

Run:

```bash
npm run check:build
```

Expected: production build and Worker typecheck pass.

- [ ] **Step 3: Run full check**

Run:

```bash
npm run check:full
```

Expected: tests, build, Worker typecheck, Worker dry-run, and audit pass.

- [ ] **Step 4: Start local Worker**

Run in one terminal:

```bash
npm run live:worker
```

Expected: Wrangler dev serves the Worker on `127.0.0.1:8787`.

- [ ] **Step 5: Start local site**

Run in another terminal:

```bash
npm run live:site
```

Expected: Vite serves the site on `127.0.0.1:5174`.

- [ ] **Step 6: Run browser smoke test**

Run:

```bash
npm run smoke:local
```

Expected: smoke script passes home, portfolio, illustrations, docs, admin, and Worker checks.

- [ ] **Step 7: Commit verification fix if needed**

If any verification step required source fixes, commit those fixes with:

```bash
git add <fixed-files>
git commit -m "fix: stabilize maintainability migration"
```

Expected: no commit is created if verification passed without further edits.

---

## Self-Review

- Spec coverage: source boundary cleanup is covered by Tasks 2-4; maintainer
  docs are covered by Task 5; script ladder and local live smoke are covered by
  Tasks 6-7; `/admin/` preservation is explicit in file structure and task
  boundaries.
- Placeholder scan: the plan does not contain open-ended implementation steps
  or marker text that would require later filling.
- Type consistency: moved path names are consistent with the approved target
  layout: `src/site/pages`, `src/site/components`, `src/site/runtime`, and
  `src/site/styles`.

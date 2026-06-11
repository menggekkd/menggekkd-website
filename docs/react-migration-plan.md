# React Migration Plan

## Goal

Migrate the site toward TypeScript React in small slices while preserving the Vite multi-page app shape, path-based public URLs, and current test/build gates.

## Current Architecture

- Public pages, `/admin/`, and `/docs/` are Vite HTML entries declared in `vite.config.ts` and built into one `dist/` output for a single Cloudflare Pages project.
- Admin is a React shell mounted at `admin/index.html`; route ownership lives in `src/admin/data/admin-routes.ts` and route UI lives under `src/admin/react/*.tsx`.
- Docs is a React portal mounted at `docs/index.html`, using `/docs/*` path routing from `src/docs/routing.ts`.
- Shared data, contracts, utilities, and CSS live under `src/data`, `src/shared`, `src/utils`, `src/components`, `src/site/styles`, and `src/site/styles/global.css`.
- React, React DOM, `@vitejs/plugin-react`, JSX TypeScript config, Vitest, and visual parity scripts are already present.

## Non-Goals

- Do not replace the Vite MPA with React Router, Next.js, or a single app shell.
- Do not change public URLs, path-based admin/docs routes, Cloudflare output directory, or sitemap behavior without an explicit deploy-contract change.
- Do not rewrite all DOM component factories in one pass.
- Do not split admin or docs back into separate Cloudflare Pages projects without an explicit deploy-contract change.
- Do not make visual redesigns during migration slices unless a slice explicitly approves a baseline update.

## Migration Principles

- Keep each HTML entry responsible for bootstrapping its own page.
- Convert one isolated surface at a time, starting where React islands already exist.
- Keep data modules and contract modules framework-agnostic so Worker, admin, docs, and public pages can keep sharing them.
- Prefer React adapters around existing behavior before deleting mature TypeScript DOM code.
- Preserve CSS class names first; move styling only after visual parity is stable.
- Add or update focused Vitest coverage before each migrated slice lands.

## Phases

### Phase 1: Stabilize Admin Islands

- Keep new admin page work inside `src/admin/react/*.tsx` route components.
- Auth and layout now mount through `src/admin/react/AdminApp.tsx`; `src/admin/admin.ts` is only CSS imports plus the root mount.
- Keep `mountReactIsland` as the admin compatibility bridge for lifecycle cleanup and repeated renders. Internally it should delegate to the shared `src/shared/react/mountReactRoot.tsx` helper so React root ownership is consistent across future entries.
- Add or keep jsdom tests next to each migrated admin component to verify route behavior, auth callbacks, navigation hooks, and unmount-safe rerenders.

### Phase 1.5: Prepare Admin App Root

- Extract the navigation and page metadata from `src/admin/admin.ts` into a typed route module before changing runtime behavior.
- Stop mutating `NavItem.onClick` in-place. Model admin pages as route records with `id`, `title`, `icon`, and a component or loader.
- Break the dashboard-to-entry dependency by replacing `AdminDashboardIsland` imports of `adminNavigate` with an `onNavigate` prop or a narrow React context.
- Convert `AdminLayoutIsland` toward a controlled shell that receives `activeId`, `title`, `sections`, and `onLogout`.
- Add `src/admin/react/AdminApp.tsx` only after those route and navigation seams are in place. `src/admin/admin.ts` should then become CSS imports plus a root mount. Completed by the admin root migration.

### Phase 2: Extract Shared React Primitives

- Introduce shared React-only primitives under a focused path such as `src/react/` or `src/components/react/` once at least two pages need the same React component.
- Keep existing non-React factories in `src/components/*.ts` until their callers are migrated.
- Reuse shared data from `src/data/*`, contracts from `src/shared/contracts/*`, and helpers from `src/utils/*` without adding React dependencies to those modules.
- Avoid global providers unless multiple migrated entries need the same state.

### Phase 2.5: Split Public Content Reads From Admin Mutations

- Move read-only public content access out of `src/admin/data/bridge.ts` before migrating gallery, docs, or document pages.
- Add a framework-agnostic public adapter, for example `src/shared/content/publicContent.ts` or `src/site/data/publicContent.ts`, that exposes only public reads and merge helpers.
- Keep admin writes, deletes, auth-aware actions, and dashboard-only APIs in `src/admin/*`.
- Update public pages and docs to depend on the read-only adapter instead of importing from the admin namespace.
- Keep document markdown transforms and admin document conversion framework-neutral so docs, public pages, and admin previews can share them without importing admin runtime code.

### Phase 3: Migrate Docs Entry

- Keep `src/docs/main.ts` as the docs React bootstrap.
- Keep `docs/index.html` in the main Vite build and serve docs from `/docs/`.
- Preserve document routing and markdown behavior behind the `/docs/*` URL contract.
- Use visual parity coverage for docs home, section listing, and article screens before replacing existing DOM rendering.

### Phase 4: Migrate Public Pages Incrementally

- Convert one public page entry at a time, matching the existing Vite inputs in `vite.config.ts`.
- Keep each page script mounted from its existing HTML file, such as `index.html`, `about.html`, `portfolio.html`, and `works/*.html`.
- Start with low-state pages such as `src/main.ts`, `src/site/pages/404.ts`, `src/site/pages/redirect.ts`, and `src/site/pages/age-gate.ts`, then move to gallery or media-heavy pages after shared React primitives and public content reads are proven.
- Preserve `mountHeader`, `mountFooter`, language-change behavior, SEO updates, safe URL handling, and external link interception until React equivalents are tested.
- Migrate `videos.ts`, `illustrations.ts`, `portfolio.ts`, and `about.ts` after the public content adapter exists.
- Leave `Lightbox.ts`, `DocumentPage.ts`, and `DocumentTOC.ts` until later slices because they carry document-level handlers, markdown HTML injection, TOC observers, or singleton APIs. `3d.ts`, `document.ts`, `privacy-policy.ts`, and `WorkProcessView.ts` have since moved to React page/island boundaries or been retired.

### Phase 5: Retire DOM Factories

- Delete or simplify old DOM factories only after all callers have moved to React.
- Keep file moves mechanical and narrow; avoid changing import paths and behavior in the same slice.
- Remove compatibility wrappers after the entrypoints no longer depend on legacy render functions.
- Run a full gate after each deletion slice because shared components affect multiple pages.

## Risks

- MPA drift: adding a client router could bypass existing HTML inputs, sitemap assumptions, or deploy outputs.
- Visual drift: React markup may alter layout, focus order, or CSS selectors even when behavior looks equivalent.
- Lifecycle leaks: React roots mounted into existing DOM containers must unmount before rerender or replacement.
- Shared-module coupling: importing React from `src/data`, `src/shared`, or `src/utils` would make Worker and non-React code harder to reuse.
- Namespace coupling: public and docs bundles currently import `src/admin/data/bridge.ts`; keep admin-only mutations and auth-aware APIs out of public runtime bundles during migration.
- Navigation coupling: dashboard quick actions currently depend on the admin entry module for navigation. This should become a prop/context dependency before introducing a single `AdminApp` root.
- Test gaps: jsdom tests can miss visual regressions, so migrated UI surfaces need visual parity checks where screenshots already exist.
- Bundle growth: duplicated React bootstraps across MPA entries are acceptable during migration, but shared chunks should be checked before large public-page conversions.

## Validation Commands

Run focused checks for each slice:

```bash
npm test
npm run build
```

`build:admin` and `build:docs` are compatibility aliases for the single build:

```bash
npm run build:admin
npm run build:docs
```

Run visual parity checks before and after UI migration slices:

```bash
npm run visual:baseline
npm run visual:compare
```

For targeted work, use direct Vitest commands before the full gate:

```bash
npx vitest run src/admin/react/AdminApp.test.tsx
npx vitest run src/utils/markdown.test.ts
```

## Done Criteria

- The migrated slice keeps the same HTML entry and Vite config contract.
- Existing public URLs and build outputs still work.
- TypeScript, Vitest, relevant build scripts, and visual parity checks pass for the touched surface.
- Legacy code remains only where it still has active callers.

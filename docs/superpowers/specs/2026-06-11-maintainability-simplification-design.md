# Maintainability Simplification Design

## Purpose

This project is being handed back to a maintainer who may not be comfortable
with the full Vite, React, Worker, and Cloudflare stack. The goal is to reduce
future maintenance burden without changing the existing `/admin/` product
design or public URLs.

The simplification should make three things obvious:

- where to edit public site pages and content;
- which areas are stable infrastructure and should usually be left alone;
- which commands prove a change is safe enough to hand off or deploy.

## Current Problem

The repository currently contains several valid systems in one place:

- public portfolio pages;
- reusable public UI islands;
- a docs portal;
- the existing admin app;
- shared API/content contracts;
- a Cloudflare Worker API;
- asset generation and visual parity scripts.

The code is not fundamentally broken, but the maintenance entry points are
spread across `src/pages`, `src/components`, `src/styles`, `src/site`,
`src/admin`, `src/docs`, `src/shared`, `src/data`, and `worker`. A less
technical maintainer has to understand too much of the tree before making a
small change.

## Goals

- Preserve the existing `/admin/` UI, route model, and workflows.
- Preserve public URLs, Vite multi-page output, Cloudflare Pages deployment,
  and the active Worker deployment contract.
- Move public-site-only source into one clearer `src/site/` boundary.
- Keep admin, docs, shared contracts, data, and Worker code visibly separate.
- Add root-level and maintenance documentation that explains common edits in
  non-specialist language.
- Add low-friction npm scripts for daily checks, handoff checks, and full
  release checks.
- Add a Cloudflare-backed local live smoke workflow using Vite plus Wrangler
  dev, with a repeatable checklist or script.
- Keep behavior changes minimal during path moves; path migration should be
  mechanical and covered by tests/build.

## Non-Goals

- Do not redesign, remove, or rewrite `/admin/`.
- Do not introduce Next.js, React Router, a monorepo, a new CMS, or a new
  deployment platform.
- Do not split the site into multiple Cloudflare Pages projects.
- Do not replace the current content model unless a specific future feature
  requires it.
- Do not use this pass for visual redesigns or feature additions.

## Target Source Layout

After the cleanup, the tree should read as follows:

```text
src/
  site/
    pages/        Public page entries and page-level React components.
    components/   Public site UI islands and browser helpers.
    styles/       Public site CSS.
    runtime/      Public React mounting and site runtime helpers.
  admin/          Existing /admin/ app. Preserve behavior and UI.
  docs/           Docs portal app.
  shared/         Shared contracts, API clients, content bridge, React root helper.
  data/           Static structured content used by public/admin/docs surfaces.
  content/        Markdown/source content.
  utils/          Small framework-neutral browser/data utilities.
```

The existing `worker/` directory remains separate from `src/` because it has a
different runtime, deployment command, and typecheck command.

## Migration Decisions

- Move `src/pages/*` to `src/site/pages/*`.
- Move public-only `src/components/*` and `src/components/lightbox/*` to
  `src/site/components/*`.
- Move public-only `src/styles/*` to `src/site/styles/*`.
- Move `src/site/react/*` to `src/site/runtime/*` so the purpose is clearer.
- Keep `src/admin/*` in place, including current React manager components.
- Keep `src/docs/*` in place.
- Keep `src/shared/*`, `src/data/*`, `src/content/*`, and `src/utils/*` in
  place unless imports prove a file is actually public-site-only.
- Update Vite HTML entries and tests to import from the new paths.
- Avoid TypeScript path aliases for this pass. Relative imports are more
  explicit for a maintainer who is reading files directly.

## Maintenance Documentation

Add or update these documents:

- `README.md`: project overview, most common commands, deployment summary, and
  a "where do I change this?" table.
- `docs/maintenance/README.md`: maintainer landing page.
- `docs/maintenance/architecture.md`: plain-language map of public site,
  admin, docs, shared modules, Worker, and assets.
- `docs/maintenance/recipes.md`: common tasks such as editing public text,
  adding artwork data, adding a public page, editing docs content, and checking
  admin behavior.
- `docs/maintenance/checks.md`: daily, handoff, full, and live smoke checks.
- `docs/maintenance/cloudflare-live-test.md`: exact Vite + Wrangler dev smoke
  workflow and remote Cloudflare verification notes.

Existing deeper documents such as `docs/refactor-handoff.md` and
`docs/react-migration-plan.md` remain available, but the new maintenance docs
become the first stop for a future maintainer.

## Npm Script Contract

Add a smaller command ladder:

- `npm run check`: fast daily check; run typecheck and Vitest.
- `npm run check:build`: handoff check; run production build and Worker
  typecheck.
- `npm run check:full`: release-level check; run tests, production build,
  Worker typecheck, Worker dry-run, and audit.
- `npm run live:site`: start Vite on a fixed localhost port for smoke testing.
- `npm run live:worker`: start Wrangler dev on a fixed localhost port.
- `npm run smoke:local`: run a browser smoke check against local Vite and
  Wrangler dev when both are already running.

Keep the existing specialized scripts such as `assets:thumbs`,
`visual:baseline`, `visual:compare`, and D1 migration commands. `npm run verify`
can remain as an alias for `npm run check:full` so existing habits do not
break.

## Cloudflare Live Test Strategy

Cloudflare live testing reduces deployment risk, but it does not prove every
visual detail or content edit is correct. The intended confidence chain is:

1. TypeScript catches invalid imports and type-level regressions.
2. Vitest catches data, rendering, shared contract, and Worker behavior
   regressions.
3. Vite production build catches bundle and HTML-entry regressions.
4. Wrangler dry-run catches Worker deploy configuration errors.
5. Local live smoke with Vite plus Wrangler dev catches real browser, CORS,
   admin login, and API integration failures before deployment.
6. Optional remote smoke after deploy verifies the Cloudflare-hosted site and
   Worker respond correctly.

The smoke workflow should cover:

- home page loads;
- portfolio or work gallery page loads;
- docs route loads;
- `/admin/` login screen loads;
- local dev admin access works when Wrangler dev is running;
- dashboard route loads after login;
- at least one Worker-backed API request succeeds.

## Testing And Verification

Path moves should be done in small groups and verified after each group with
focused tests where practical. Final verification for this pass is:

```bash
npm run check
npm run check:build
npm run check:full
```

When the local live workflow is available:

```bash
npm run live:worker
npm run live:site
npm run smoke:local
```

Visual parity commands remain useful when public layout changes are suspected:

```bash
npm run visual:baseline
npm run visual:compare
```

## Risks

- Mechanical path moves can break imports even when behavior is unchanged.
- CSS import order can affect public page styling after moving files.
- Vite multi-page inputs must be updated carefully so public URLs still build.
- Admin imports may reference moved shared/public files; those references must
  be updated without changing admin behavior.
- Local Wrangler state can be stale; live smoke docs should mention resetting
  local D1 state when schema mismatches appear.

## Acceptance Criteria

- `/admin/` still looks and behaves the same for existing maintainer flows.
- Public pages, docs portal, and Worker continue to build from the same root
  project.
- Public-site-only code is grouped under `src/site/`.
- A new maintainer can start from `README.md` and find the correct edit path
  for common tasks without reading historical migration plans.
- The simplified npm script ladder is present and documented.
- Cloudflare local live smoke steps are documented and runnable.
- Final checks pass before handoff.

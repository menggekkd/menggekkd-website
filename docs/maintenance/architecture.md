# Architecture Map

The repository is one Vite multi-page app plus one Cloudflare Worker.

## Public Site

`src/site/` owns the public website.

- `src/site/pages/`: public HTML entry scripts and page-level React components.
- `src/site/components/`: public UI pieces such as header, footer, gallery,
  carousel, document rendering, and lightbox.
- `src/site/runtime/`: small public React runtime helpers such as page mounting,
  language hooks, and SEO effects.
- `src/site/styles/`: public CSS, including global styles and page-specific
  styles.

Most public-site maintenance should stay inside this boundary.

## Admin App

`src/admin/` owns the existing `/admin/` app. The current admin design and
workflow are intentionally preserved. Routine public-site edits should not
require admin UI changes.

Admin route ownership starts in `src/admin/data/admin-routes.ts`. React manager
screens live under `src/admin/react/`. Admin-only UI helpers and styles live
under `src/admin/components/` and `src/admin/styles/`.

## Docs Portal

`src/docs/` owns the `/docs/` portal. It uses path-based routing under
`/docs/*` and reuses public site chrome from `src/site/components/`.

## Shared Code

`src/shared/` contains code shared across browser apps and the Worker-facing
API contract:

- `src/shared/contracts/`: runtime schemas and exported TypeScript types.
- `src/shared/api/`: browser API configuration and HTTP helpers.
- `src/shared/content/`: public content merge/read helpers.
- `src/shared/react/`: generic React root mounting.

Keep React page-specific code out of `src/shared` unless more than one app
needs the same framework-level helper.

## Data And Content

`src/data/` contains structured TypeScript content such as artwork lists,
navigation, i18n strings, embeds, and work process data.

`src/content/` contains Markdown/source documents.

Prefer changing these files before changing rendering code when the task is a
content update.

## Worker

`worker/` is the active Cloudflare Worker API. It has its own `tsconfig`,
Wrangler config, migrations, handlers, auth helpers, and tests.

Use root scripts for common checks. Use `npm run worker:dev` or
`npm run live:worker` when testing Worker-backed admin behavior locally.

Worker routes are mounted from `worker/src/router.ts`. Handler files under
`worker/src/handlers/` should stay focused on request/response behavior, while
shared HTTP helpers live under `worker/src/http/` and storage adapters live
under `worker/src/storage/`.

Authentication code lives under `worker/src/auth/`. Browser-facing shared
contract shapes should be added to `src/shared/contracts/` only when both the
Worker and browser code need the same runtime schema or TypeScript type.

## Public Assets

`public/` contains static assets served directly by Vite/Cloudflare Pages.
Artwork originals and generated thumbnails live here. Asset generation scripts
live in `scripts/`.

Generated local output is intentionally excluded from the project map. Build
directories, local Wrangler state, Playwright output, and smoke screenshots are
developer-machine artifacts and should not be used as source-of-truth files.

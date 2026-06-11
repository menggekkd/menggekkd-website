# MengGeKKD Website

This repository contains the MengGeKKD public portfolio site, the existing
`/admin/` app, the docs portal, and the Cloudflare Worker API.

## Project Areas

| Area | Purpose |
| --- | --- |
| `src/site/` | Public website pages, shared public UI, runtime helpers, and CSS. |
| `src/admin/` | Existing admin interface and admin-only utilities. |
| `src/docs/` | `/docs/` portal routing and React views. |
| `src/shared/` | Shared contracts, browser API helpers, public content helpers, and React mounting helpers. |
| `src/data/` | Structured artwork, navigation, i18n, embed, document, and work-process data. |
| `src/content/` | Markdown/source documents. |
| `public/` | Static assets served directly, including artwork images, thumbnails, fonts, and favicons. |
| `worker/` | Cloudflare Worker API, D1 migrations, handlers, auth, and Worker tests. |
| `scripts/` | Local maintenance scripts for smoke checks, migrations, visual parity, and asset generation. |

For more detail, start with `docs/maintenance/architecture.md`.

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

## Local Development

Install dependencies once:

```bash
npm install
```

Start the public site:

```bash
npm run dev
```

For Worker-backed admin testing, run the Worker and site together:

```bash
npm run live:worker
npm run live:site
```

Then open `http://127.0.0.1:5174/admin/` and use local dev access.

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

## Push-Ready Checklist

Before pushing a routine change:

```bash
npm run check
```

Before a handoff, deployment, or Worker/admin/shared-contract change:

```bash
npm run check:build
```

For release-level confidence:

```bash
npm run check:full
```

`check:full` includes tests, production build, Worker typecheck, Worker dry-run
deploy, and `npm audit`. If it fails because Cloudflare credentials are not
available locally, run the remaining checks and note the missing environment in
the handoff.

## Deployment Notes

- The public site is built by Vite.
- The Worker is configured under `worker/wrangler.toml`.
- D1 schema changes live under `worker/migrations/`.
- Admin authentication requires Worker secrets documented in
  `docs/maintenance/cloudflare-live-test.md`.
- Generated local output such as build directories, Wrangler state, smoke-test
  screenshots, and Playwright artifacts should stay untracked.

## Maintenance Guide

Start with `docs/maintenance/README.md`. It links to the architecture map,
common edit recipes, local checks, and Cloudflare live smoke workflow.

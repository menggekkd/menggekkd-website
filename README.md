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

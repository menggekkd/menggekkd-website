# Maintenance Guide

This guide is the first stop for routine maintenance. The deeper migration
notes in `docs/` are useful historical context, but day-to-day changes should
start here.

## Read These First

| Document | Purpose |
| --- | --- |
| `architecture.md` | Explains the project areas and ownership boundaries. |
| `recipes.md` | Gives exact edit paths for common maintenance tasks. |
| `checks.md` | Explains which verification command to run and when. |
| `cloudflare-live-test.md` | Explains local Vite plus Wrangler smoke testing. |

## Maintenance Rule

Change the narrowest area that owns the behavior:

1. Public content or page change: start in `src/site/pages`, `src/data`, or
   `src/content`.
2. Shared rendering or utility change: use `src/site/components`,
   `src/site/runtime`, `src/shared`, or `src/utils`.
3. Existing admin or Worker change: touch `src/admin` or `worker` only when the
   task explicitly requires it.

Do not redesign `/admin/` as part of routine public-site maintenance.

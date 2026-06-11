# Maintenance Guide

This guide is the first stop for routine maintenance. Keep durable project
instructions here so the rest of the repository can stay focused on source
code, production assets, and maintained documentation.

## Read These First

| Document | Purpose |
| --- | --- |
| `architecture.md` | Explains the project areas and ownership boundaries. |
| `recipes.md` | Gives exact edit paths for common maintenance tasks. |
| `checks.md` | Explains which verification command to run and when. |
| `cloudflare-live-test.md` | Explains local Vite plus Wrangler smoke testing. |

## Repository Hygiene

Keep the repository focused on source code, production assets, and durable
documentation.

Commit:

- source files under `src/`, `worker/`, `scripts/`, and root HTML entries;
- static production assets under `public/`;
- D1 migrations under `worker/migrations/`;
- maintenance docs under `docs/maintenance/`.

Do not commit:

- build output such as `dist/`, `dist-admin/`, or `dist-docs/`;
- local smoke screenshots or Playwright output under `output/` or
  `test-artifacts/`;
- local Wrangler state under `.wrangler/` or `worker/.wrangler/`;
- one-off handoff notes, task boards, or agent planning files.

## Maintenance Rule

Change the narrowest area that owns the behavior:

1. Public content or page change: start in `src/site/pages`, `src/data`, or
   `src/content`.
2. Shared rendering or utility change: use `src/site/components`,
   `src/site/runtime`, `src/shared`, or `src/utils`.
3. Existing admin or Worker change: touch `src/admin` or `worker` only when the
   task explicitly requires it.

Do not redesign `/admin/` as part of routine public-site maintenance.

## Before Pushing

1. Run `git status --short` and check every changed path.
2. Remove generated local output if it appears in the index.
3. Run the check level that matches the change; see `checks.md`.
4. For Worker/admin/auth/content-write changes, run the local live workflow in
   `cloudflare-live-test.md` when the local Cloudflare tools are available.
5. Update docs in the same change when behavior, commands, deployment steps, or
   ownership boundaries change.

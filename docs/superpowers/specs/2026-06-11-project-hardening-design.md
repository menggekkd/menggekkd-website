# Project Hardening Design

## Scope

This pass hardens the existing Vite/React portfolio, admin app, docs portal, and
active Cloudflare Worker without changing the visual design or public content
model. The work follows the approved improvement list: CI verification,
legacy Worker cleanup, SEO/static metadata fixes, admin auth cleanup, Markdown
preview consistency, asset loading improvements, D1 migration workflow, and
visual parity documentation.

## Architecture

The public/admin/docs apps continue to build as one Vite multi-page output.
Verification lives in root npm scripts and GitHub Actions, while Worker checks
run from the active `worker/` directory. Runtime behavior stays inside existing
boundaries: browser API helpers under `src/shared/api`, admin UI under
`src/admin/react`, public rendering under `src/components` and `src/pages`, and
Worker HTTP/auth/data behavior under `worker/src`.

## Decisions

- Keep the current branch and worktree; do not create a branch or worktree.
- Remove `workers/` because it is documented as legacy and should not be
  deployed for the current site.
- Add deterministic scripts for project verification rather than relying on
  ad-hoc terminal commands.
- Keep static artwork source files, but add generated thumbnail assets and
  route grid thumbnails through those smaller files when present.
- Use local npm-managed icon CSS instead of a production CDN stylesheet.
- Keep D1 schema readable, and add a small migration runner contract around
  Wrangler D1 commands so local and remote schema changes become repeatable.
- Treat visual parity as an explicit local/CI artifact workflow; compare should
  fail clearly when baselines are missing.

## Testing Strategy

Each behavior change gets focused Vitest coverage before implementation. Final
verification runs the unit suite, production build, active Worker typecheck,
Worker dry-run deploy, and npm audit. Visual parity compare is documented but
not part of the default green gate until baselines are intentionally accepted.


# Checks

Use the lightest command that gives enough confidence for the change.

## Daily Check

Run this after routine code or content edits:

```bash
npm run check
```

This runs TypeScript and Vitest. It is the default check before committing
normal source changes.

## Handoff Check

Run this before handing the project to someone else or preparing a deploy:

```bash
npm run check:build
```

This verifies the production Vite build and Worker typecheck.

## Full Check

Run this before release-level handoff or when a change touches shared contracts,
Worker code, auth, admin data writes, or deployment configuration:

```bash
npm run check:full
```

This runs tests, build, Worker typecheck, Worker dry-run deploy, and audit.

If `worker:dry-run` cannot run because Wrangler is missing Cloudflare account
state or credentials on the current machine, run these checks separately and
record the missing Cloudflare environment in the handoff:

```bash
npm run test
npm run build
npm run worker:typecheck
npm run security:audit
```

Do not treat a skipped dry-run as equivalent to a passing dry-run.

## Push Readiness

Use this quick sequence before pushing:

```bash
git status --short
npm run check
```

Escalate to `npm run check:build` when changed files include `vite.config.ts`,
root HTML entries, `src/shared/`, `src/admin/`, or `worker/`.

Escalate to `npm run check:full` when changed files include auth, deployment
configuration, D1 migrations, Worker handlers, admin writes, or dependency
updates.

## Visual Parity

Use visual parity when public layout may have changed:

```bash
npm run visual:baseline
npm run visual:compare
```

Only refresh baselines when the visual change is intentional.

## Local D1 State

Wrangler local D1 state can become stale after schema changes. If admin document
or image-folder APIs fail locally with missing table or column errors, reset the
local Wrangler D1 state or apply the missing migrations before debugging UI
code.

Local D1 databases live under `worker/.wrangler/` and are not source files.
Never copy local SQLite state into a commit. Durable schema changes belong in
`worker/migrations/`.

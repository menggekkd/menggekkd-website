# Security Handoff

## What Changed

- Markdown rendering now sanitizes generated HTML before inserting it into document pages.
- External redirect and age-gate targets now reject unsupported protocols such as `javascript:` and `data:`.
- `/api/documents` only returns public documents unless the request is authenticated.
- `/api/documents/:slug` now lets the Worker enforce direct document visibility checks.
- Admin auth now also sets an HttpOnly `admin_token` cookie for cross-subdomain Worker auth.
- Image uploads now reject unsupported MIME types, oversized files, and oversized batches before writing to R2.
- Legacy admin content/assets endpoints were added under `/api/content` and `/api/assets` for compatibility.
- Worker TypeScript checks and regression tests were added.

## Before Deploying

Set or verify these Worker secrets:

```bash
cd worker
npx wrangler secret put ADMIN_PASSWORD_HASH
npx wrangler secret put JWT_SECRET
```

Use a strong admin password and store its SHA-256 hex digest in `ADMIN_PASSWORD_HASH`.
Use a long random value for `JWT_SECRET`.

## Verification Commands

```bash
npm test
npm run build
npm run build:admin
npm run build:docs
npx tsc --noEmit -p worker/tsconfig.json
npx wrangler deploy --dry-run --config worker/wrangler.toml
```

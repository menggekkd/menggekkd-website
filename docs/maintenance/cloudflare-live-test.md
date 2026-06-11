# Cloudflare Live Test

Use this workflow to test the site against a local Cloudflare Worker runtime.
It reduces integration risk, especially for `/admin/`, CORS, and Worker-backed
API calls. It does not replace code review, content review, or visual review.

## Local URLs

| Service | URL |
| --- | --- |
| Site | `http://127.0.0.1:5174/` |
| Worker | `http://127.0.0.1:8787/` |
| Admin | `http://127.0.0.1:5174/admin/` |

## Run The Local Live Test

Start the Worker in one terminal:

```bash
npm run live:worker
```

Start the site in another terminal:

```bash
npm run live:site
```

Run the smoke check after both servers are ready:

```bash
npm run smoke:local
```

The smoke check covers:

- home page;
- portfolio page;
- illustrations page;
- docs route;
- admin login screen and local dev dashboard;
- a Worker API response.

## Manual Admin Smoke

Open `http://127.0.0.1:5174/admin/` and use local dev access. Confirm:

- Dashboard loads.
- Image Hosting opens.
- Document Pages opens.
- Markdown Editor opens and preview updates.
- Sign Out returns to the login screen.

## Remote Cloudflare Verification

After deployment, check the production site URL and the Worker-backed admin
flows manually. Remote verification should focus on environment-specific risks:

- Cloudflare Pages serves current assets.
- Worker routes respond.
- CORS allows the deployed site.
- D1-backed admin data loads.

## Required Worker Secrets

Admin authentication depends on these Worker secrets:

```bash
cd worker
npx wrangler secret put ADMIN_PASSWORD_HASH
npx wrangler secret put JWT_SECRET
```

Use a strong admin password and store its SHA-256 hex digest in
`ADMIN_PASSWORD_HASH`. Use a long random value for `JWT_SECRET`.

## Deployment Verification Commands

Before deploying Worker/admin/auth changes, run:

```bash
npm run test
npm run build
npm run worker:typecheck
npm run worker:dry-run
```

`npm run check:full` includes these checks plus `npm audit`. If
`worker:dry-run` cannot run on the current machine because Wrangler is not
authenticated, document that explicitly before handoff.

## Security-Sensitive Behavior To Preserve

- Markdown-rendered document HTML must be sanitized before insertion into the
  page.
- External redirect and age-gate targets must reject unsupported protocols such
  as `javascript:` and `data:`.
- Public document APIs must not return private documents without
  authentication.
- Direct document lookups should let the Worker enforce visibility checks.
- Admin auth should support the HttpOnly `admin_token` cookie for
  cross-subdomain Worker auth.
- Image uploads should reject unsupported MIME types, oversized files, and
  oversized batches before writing to R2.

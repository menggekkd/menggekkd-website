# Refactor Handoff

This note summarizes the current project shape after the React and API
refactor cleanup. It is meant for the next maintainer who needs to understand
where to make changes and which checks to run.

## Active Entry Points

- Public site: `npm run build`, output in `dist/`
- Admin app: `npm run build:admin`, output in `dist-admin/`
- Docs portal: `npm run build:docs`, output in `dist-docs/`
- Active data API Worker: `worker/`, deployed with `npm run worker:deploy`
- Legacy admin Worker: `workers/`, retained only for historical context and
  the legacy auth regression test. Do not deploy it for the current site.

## Main Architecture Boundaries

- `src/site/react/` mounts public React pages without changing the Vite MPA
  HTML-entry model.
- `src/admin/react/` contains the admin React shell and islands. The older
  `src/admin/components/*.ts` files are compatibility wrappers where callers
  still expect renderer functions.
- `src/docs/react/` owns the docs portal UI. Routing helpers stay in
  `src/docs/routing.ts` and data reads go through `src/shared/content/`.
- `src/shared/contracts/` defines runtime API schemas and exported TypeScript
  types shared by the browser apps and Worker.
- `worker/src/` contains the active Worker handlers, auth helpers, HTTP
  helpers, router, and storage types.

## Cleanup Completed

- Admin route load failures now render dynamic error messages with
  `textContent` instead of interpolating them into `innerHTML`.
- A regression test covers route error messages that contain HTML-like text:
  `src/admin/react/AdminApp.test.tsx`.
- Visual parity coverage now includes public home, portfolio, illustrations,
  3D works, videos, admin, and docs screens at desktop and mobile sizes.
- Third-party embed frames are replaced with stable local fixtures during
  visual capture to avoid unrelated YouTube, Bilibili, or Sketchfab diffs.
- Document, document-folder, and image-folder full replacement writes now use
  D1 `batch` calls before cache invalidation.
- Local Admin live testing now works against Wrangler dev: Worker CORS accepts
  localhost origins, and the `dev-local-admin` token is accepted only when the
  Worker request URL is local (`localhost`, `127.0.0.1`, or `::1`).
- `workers/` is explicitly documented as legacy so the active `worker/`
  deployment path is harder to confuse.

## Verification Commands

Run these before handing off or deploying:

```bash
npm test
npm run build
npm run build:admin
npm run build:docs
npm run visual:baseline
npm run visual:compare
```

Use `npm run visual:baseline` only when accepting intentional visual output for
the current machine. After that, `npm run visual:compare` should report 24
passing screenshots. The comparison allows up to 100 changed pixels per
screenshot for tiny webfont/icon antialiasing noise.

## Admin Live Smoke

For a browser-level admin check, run the Worker and Admin Vite app together:

```bash
cd worker && npx wrangler dev --ip 127.0.0.1 --port 8787
npx vite --config vite.admin.config.ts --host 127.0.0.1 --port 5174 --strictPort
```

Open `http://127.0.0.1:5174/admin.html`, use **Local Dev Access**, then verify:

- Dashboard loads without page errors.
- Image Hosting opens and shows the upload zone.
- Document Pages opens, can create and save a document through the Worker API.
- Markdown Editor updates the preview as text is typed.
- Sign Out returns to the login screen.

If local D1 was created before the current document schema, `schema.sql` may
fail partway because it is not idempotent. Reset the local Wrangler D1 state or
apply the missing document columns/tables before testing document APIs.

## Notes For Future Work

- Public visual baselines are stored under ignored `test-artifacts/visual/`.
  They are local verification artifacts, not committed source files.
- The public, admin, and docs apps still share the same Vite repository. Avoid
  replacing the MPA setup with a client router unless URL and deploy contracts
  are intentionally redesigned.
- If `workers/` is no longer needed, remove it in a separate cleanup change
  after confirming no Cloudflare dashboard project still points at
  `workers/wrangler.toml`.

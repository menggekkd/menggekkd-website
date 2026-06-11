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

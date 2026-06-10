# Legacy Worker

This directory contains the legacy admin API Worker kept for historical context
and the regression test in `workers/api/index.test.ts`.

Do not deploy this Worker for the current site. The active data API is:

- Source: `worker/`
- Config: `worker/wrangler.toml`
- Scripts: `npm run worker:dev` and `npm run worker:deploy`

If the legacy API is no longer needed, remove this directory and its test in a
dedicated cleanup change after confirming no Cloudflare project still points at
`workers/wrangler.toml`.

# Visual Parity Baselines

Use these checks before and after each React migration slice to keep the Admin and Docs UI from drifting.

## Commands

```bash
npm run visual:baseline
npm run visual:compare
```

`visual:baseline` builds Admin and Docs, starts local static servers, mocks Worker API payloads in the browser, and saves screenshots under `test-artifacts/visual/baseline`.

`visual:compare` repeats the same capture into `test-artifacts/visual/current`, compares it with the baseline, writes pixel diffs to `test-artifacts/visual/diff`, and writes `test-artifacts/visual/report.json`.

## Covered Screens

- Admin login
- Admin dashboard
- Admin document manager
- Admin image manager
- Docs home
- Docs section listing
- Docs article page

Each screen is captured at desktop `1440x1000` and mobile `390x844`.

## Rules

- Regenerate baselines only when an intentional visual change is approved.
- Run `npm run visual:compare` after each React migration slice.
- The mock data in `scripts/visual-parity.mjs` is intentionally stable and should only change when a screen needs a new baseline fixture.
- The generated `test-artifacts/` folder is ignored by git.

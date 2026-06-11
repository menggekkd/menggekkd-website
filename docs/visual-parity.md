# Visual Parity Baselines

Use these checks before and after visual or React migration work to keep the
public site, Admin, and Docs UI from drifting.

## Commands

```bash
npm run visual:baseline
npm run visual:compare
```

`visual:baseline` builds Admin and Docs, starts local static servers, mocks Worker API payloads in the browser, and saves screenshots under `test-artifacts/visual/baseline`.

`visual:compare` repeats the same capture into `test-artifacts/visual/current`, compares it with the baseline, writes pixel diffs to `test-artifacts/visual/diff`, and writes `test-artifacts/visual/report.json`.

Baselines are local review artifacts, not committed source files. A fresh clone
will not have `test-artifacts/visual/baseline`, so `npm run visual:compare`
will fail with "Missing baseline image" until `npm run visual:baseline` is run
on that machine.

## Covered Screens

- Public home
- Public portfolio
- Public illustrations
- Public 3D works
- Public videos
- Admin login
- Admin dashboard
- Admin document manager
- Admin image manager
- Docs home
- Docs section listing
- Docs article page

Each screen is captured at desktop `1440x1000` and mobile `390x844`, for 24
screenshots total. Public screens use viewport screenshots; admin and docs
screens use full-page screenshots.

Third-party embed frames are replaced with stable local fixtures during capture
so YouTube, Bilibili, or Sketchfab UI changes do not create unrelated diffs.
The compare threshold allows up to 100 changed pixels per screenshot to absorb
tiny webfont/icon antialiasing noise while still failing meaningful visual
drift.

## Rules

- Regenerate baselines only when an intentional visual change is approved.
- Run `npm run visual:baseline` once on a machine before the first compare, or
  whenever approved visual output changes.
- Run `npm run visual:compare` after each visual or React migration slice.
- The mock data in `scripts/visual-parity.mjs` is intentionally stable and should only change when a screen needs a new baseline fixture.
- The generated `test-artifacts/` folder is ignored by git.

## CI Strategy

The default CI gate runs unit tests, production build, Worker typecheck,
Worker deploy dry-run, and npm audit. Visual parity is intentionally separate
because its baseline screenshots are local artifacts. To add it to CI later,
store a reviewed baseline artifact in CI storage, restore it before compare,
and upload `test-artifacts/visual/report.json` plus `diff/` images on failure.

# Maintenance Recipes

Use the smallest recipe that matches the change.

## Edit Public Text Or Layout

Start in `src/site/pages/`.

Common files:

- Home page: `src/site/pages/home.tsx`
- About page: `src/site/pages/about.tsx`
- Contact page: `src/site/pages/contact.tsx`
- Portfolio page: `src/site/pages/portfolio.tsx`
- Works pages: `src/site/pages/illustrations.tsx`, `src/site/pages/3d.tsx`,
  `src/site/pages/videos.tsx`

If the text comes from translations, edit `src/data/i18n.ts` instead of hard
coding text in a component.

Check:

```bash
npm run check
```

## Add A Public Page

1. Add the page entry under `src/site/pages/`.
2. Add an HTML entry at the project root or under `works/`, matching the current
   multi-page structure.
3. Register the HTML file in `vite.config.ts`.
4. Add navigation data in `src/data/navigation.ts` only if the page should be in
   the site navigation.
5. Add focused tests if the page has behavior beyond static rendering.

Check:

```bash
npm run check:build
```

## Add Or Update Artwork Data

Start in `src/data/artworks/` and `public/artworks/`.

1. Add the artwork image under the matching `public/artworks/` folder.
2. Add or update the artwork record in the matching `src/data/artworks/*.ts`
   file.
3. Generate thumbnails when new image assets are added.

Check:

```bash
npm run assets:thumbs
npm run check
```

Commit both the original asset under `public/artworks/` and its generated
thumbnail under `public/artworks-thumbs/` when the thumbnail is part of the
site output. Do not commit temporary screenshots from `output/`.

## Update Docs Content

Start in `src/content/documents/` for Markdown/source content. Use `src/docs/`
only when changing docs portal behavior or routing.

Check:

```bash
npm run check
```

## Update Maintenance Documentation

Use `docs/maintenance/` for durable project instructions. Avoid adding
one-off task boards, migration diaries, or agent planning files to the repo.

Check:

```bash
npm run check
```

## Check `/admin/` After A Change

Use this when a change touches `src/admin`, `src/shared/contracts`,
`src/shared/api`, `worker`, or content that admin reads/writes.

1. Start the Worker: `npm run live:worker`.
2. Start the site: `npm run live:site`.
3. Open `http://127.0.0.1:5174/admin/`.
4. Use local dev access.
5. Confirm dashboard, image hosting, document pages, markdown editor, and sign
   out still work.

Run the automated smoke check when both local servers are running:

```bash
npm run smoke:local
```

Smoke screenshots are written under `output/` for local inspection. They are
ignored and should stay out of commits.

## Add A New Admin Feature

Only use this recipe when the feature truly belongs in `/admin/`.

1. Add the route record in `src/admin/data/admin-routes.ts`.
2. Add the React screen under `src/admin/react/`.
3. Keep admin-only helpers under `src/admin/components/` or `src/admin/utils/`.
4. Add shared API types under `src/shared/contracts/` only if Worker and browser
   code both need the same shape.
5. Add Worker endpoints under `worker/src/handlers/` only when the feature needs
   server-side data.

Check:

```bash
npm run check:full
```

## Change Worker Secrets Or Auth

Only change Worker auth behavior when the task explicitly requires it.

1. Update auth code under `worker/src/auth/` or the relevant handler.
2. Update shared browser contracts under `src/shared/contracts/` only when the
   browser needs the same runtime shape.
3. Update deployment notes in `cloudflare-live-test.md` if required secrets or
   environment assumptions change.
4. Add or update Worker tests for public/private access behavior.

Check:

```bash
npm run check:full
```

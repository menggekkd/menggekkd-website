# Shared Contracts Refactor Design

## Goal

Refactor the project toward an Admin + Docs React migration by first extracting a pure shared contracts layer used by both the frontend and Cloudflare Worker. This phase must not visually redesign the UI.

## Scope

This phase covers all Worker API payload contracts:

- Auth login/logout payloads.
- Documents, document folders, document-folder associations, SEO metadata, visibility, and sections.
- Images, image folders, upload metadata, and image patch payloads.
- Artworks, embeds, work processes, legacy content, and assets.

This phase does not migrate Admin or Docs to React yet. It prepares the data boundary so those migrations can happen with less churn.

## Architecture

Create a pure TypeScript contracts layer under `src/shared/contracts`. The layer contains Valibot schemas, derived TypeScript types, parse helpers, constants, and allowlists. It must not import DOM APIs, Vite-only modules, UI components, browser storage, Worker bindings, or CSS.

Recommended files:

- `src/shared/contracts/common.ts`: localized strings, slug, dates, section, visibility, parse helpers.
- `src/shared/contracts/auth.ts`: login/logout payloads and auth response schemas.
- `src/shared/contracts/documents.ts`: admin documents, document folders, SEO, folder associations.
- `src/shared/contracts/images.ts`: image records, folders, upload metadata, image patch payloads.
- `src/shared/contracts/content.ts`: legacy content and assets.
- `src/shared/contracts/portfolio.ts`: artworks, embeds, work processes.
- `src/shared/contracts/index.ts`: barrel exports.

The Worker imports only pure contracts and validates every external input at route boundaries. Frontend admin/data clients import the same types and parse API responses at their boundary. UI files continue using existing CSS classes and DOM structure until the React migration begins.

## Data Flow

Admin UI and Docs UI continue to call the existing client wrappers. The wrappers become contract-aware:

1. Build request payloads from UI state.
2. Parse/validate payloads with shared contracts before sending when practical.
3. Fetch from the Worker.
4. Parse/validate responses with shared contracts.
5. Return typed data to existing UI code.

The Worker also parses incoming JSON, multipart metadata, and patch payloads with the same contracts. D1/KV/R2 mappers remain responsible for translating storage rows into contract-shaped records.

## Migration Sequence

1. Add `valibot`.
2. Add `src/shared/contracts` schemas and tests.
3. Replace duplicated frontend interfaces in `src/admin/data/bridge.ts` and `src/admin/utils/api.ts` with shared contract types.
4. Validate Worker route inputs using shared contract parse helpers.
5. Keep response shapes compatible with the existing UI.
6. Run the full verification suite.
7. Begin React Admin migration only after contracts are stable.

## UI Parity Rules

Contracts refactor must not change CSS, class names, page layout, or visible copy except for already-approved security fixes. Future React phases must reuse existing CSS classes first and preserve visual output before any redesign is considered.

Before React migration begins, capture baseline screenshots for:

- Admin login.
- Admin dashboard.
- Admin document manager.
- Admin image manager.
- Docs home.
- Docs section listing.
- Docs article page.

Each migrated screen must be checked against the matching baseline at desktop and mobile widths.

## Verification

Run these commands before claiming this phase is complete:

```bash
npm test
npx tsc --noEmit
npx tsc --noEmit -p worker/tsconfig.json
npm run build
npm run build:admin
npm run build:docs
npx wrangler deploy --dry-run --config worker/wrangler.toml
```

The final handoff zip must exclude `node_modules`, `dist*`, `.git`, `.wrangler`, and `.superpowers`.

## Non-Goals

- No full-site React migration in this phase.
- No Admin or Docs UI redesign in this phase.
- No Cloudflare platform replacement.
- No change to public routes unless needed to preserve existing behavior.

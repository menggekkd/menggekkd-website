# Shared Contracts Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a pure Valibot shared contracts layer and use it at frontend and Worker API boundaries without changing visible UI.

**Architecture:** Contracts live in `src/shared/contracts` and export schemas, inferred types, and parse helpers. Admin API wrappers parse Worker responses and mutation payloads at the fetch boundary. The Worker parses request bodies with the same contracts before writing to KV, D1, or R2 metadata.

**Tech Stack:** TypeScript, Valibot, Vitest, Cloudflare Workers, Vite.

---

## File Structure

- Create `src/shared/contracts/common.ts` for shared primitives, parse helpers, localized strings, sections, visibility, and generic API response schemas.
- Create `src/shared/contracts/auth.ts` for auth request/response contracts.
- Create `src/shared/contracts/documents.ts` for document records, document folders, SEO metadata, and folder association payloads.
- Create `src/shared/contracts/images.ts` for image records, folders, upload metadata, image patches, and folder membership payloads.
- Create `src/shared/contracts/content.ts` for legacy content, assets, and stats.
- Create `src/shared/contracts/portfolio.ts` for artworks, embeds, and work processes.
- Create `src/shared/contracts/index.ts` as a pure barrel export.
- Create `src/shared/contracts/contracts.test.ts` for schema and parse-helper coverage.
- Modify `src/admin/utils/api.ts` to import shared types and parse API responses/payloads.
- Modify `src/admin/data/bridge.ts` to import shared document/folder types and parse bridge responses/payloads.
- Modify `worker/index.ts` to parse Worker route inputs at the route boundary.

## Task 1: Contract Test Scaffolding

**Files:**
- Create: `src/shared/contracts/contracts.test.ts`

- [ ] **Step 1: Write failing contract tests**

```typescript
import { describe, expect, it } from 'vitest'
import {
  parseAdminDocumentList,
  parseImagePatch,
  parseLoginPayload,
  parsePortfolioList,
  parseResponse,
  adminDocumentListSchema,
  imagePatchSchema,
  loginPayloadSchema,
  artworkListSchema,
} from './index.ts'

describe('shared API contracts', () => {
  it('parses a valid admin document list and rejects invalid visibility', () => {
    const doc = {
      slug: 'hello-world',
      meta: { title: { en: 'Hello', zh: '你好' } },
      rawContent: { en: '# Hello', zh: '# 你好' },
      section: 'docs',
      visibility: 'public',
      folders: ['root'],
      seo: {
        enabled: true,
        title: { en: 'Hello', zh: '你好' },
        description: { en: 'Short', zh: '簡短' },
      },
      createdAt: '2026-06-08T00:00:00.000Z',
      updatedAt: '2026-06-08T00:00:00.000Z',
    }

    expect(parseAdminDocumentList([doc])).toEqual([doc])
    expect(() => parseResponse(adminDocumentListSchema, [{ ...doc, visibility: 'draft' }])).toThrow(/Invalid API payload/)
  })

  it('allows image metadata patches but rejects unknown image fields', () => {
    expect(parseImagePatch({
      filename: 'miku.webp',
      alt: { en: 'Miku', zh: '初音' },
      folders: ['illustrations'],
      tags: ['blue'],
    })).toMatchObject({ filename: 'miku.webp' })

    expect(() => parseResponse(imagePatchSchema, { unknown: 'field' })).toThrow(/Invalid API payload/)
  })

  it('parses auth and portfolio payloads used by Worker routes', () => {
    expect(parseLoginPayload({ password: 'secret' })).toEqual({ password: 'secret' })
    expect(parsePortfolioList(artworkListSchema, [{
      id: 'aw-1',
      url: '/a.webp',
      thumbnail: '/a.webp',
      title: 'A',
      description: { en: 'A', zh: '甲' },
      date: '2026-06-08',
      category: 'illustrations',
      aspectRatio: 1,
      featured: false,
      externalUrl: ['https://example.com'],
    }])).toHaveLength(1)
  })
})
```

- [ ] **Step 2: Run the contract test and verify it fails**

Run: `npx vitest run src/shared/contracts/contracts.test.ts`

Expected: FAIL because `src/shared/contracts/index.ts` does not exist yet.

## Task 2: Shared Contract Implementation

**Files:**
- Create: `src/shared/contracts/common.ts`
- Create: `src/shared/contracts/auth.ts`
- Create: `src/shared/contracts/documents.ts`
- Create: `src/shared/contracts/images.ts`
- Create: `src/shared/contracts/content.ts`
- Create: `src/shared/contracts/portfolio.ts`
- Create: `src/shared/contracts/index.ts`
- Modify: `package.json`
- Modify: `package-lock.json`

- [ ] **Step 1: Install Valibot**

Run: `npm install valibot`

Expected: `package.json` includes `valibot` in dependencies and npm exits 0.

- [ ] **Step 2: Implement minimal contracts to satisfy tests**

Use Valibot schemas with `v.strictObject` for mutation payloads that must reject unknown keys, `v.object` for stored records that may contain legacy extra keys, and `v.InferOutput` for exported types.

- [ ] **Step 3: Run the contract test and verify it passes**

Run: `npx vitest run src/shared/contracts/contracts.test.ts`

Expected: PASS.

## Task 3: Admin API Boundary Parsing

**Files:**
- Modify: `src/admin/utils/api.ts`
- Modify: `src/admin/data/bridge.ts`

- [ ] **Step 1: Import shared types and parse helpers**

Replace duplicated interfaces for `ImageRecord`, `ImageFolder`, `ContentRecord`, `AssetRecord`, `AdminStats`, `AdminDocument`, and `DocFolder` with shared contract type aliases.

- [ ] **Step 2: Parse fetch responses and outgoing mutation payloads**

Use contract helpers at `request`, `apiGet`, `apiGetOne`, `apiPut`, image upload response, image folder response, document folder response, and local cache normalization boundaries.

- [ ] **Step 3: Run TypeScript and targeted tests**

Run: `npx tsc --noEmit && npx vitest run src/shared/contracts/contracts.test.ts`

Expected: both commands exit 0.

## Task 4: Worker Route Boundary Validation

**Files:**
- Modify: `worker/index.ts`
- Modify: `worker/index.test.ts`

- [ ] **Step 1: Add Worker contract parsing tests**

Add tests that authenticated PUT/PATCH routes reject invalid bodies before storage writes:

```typescript
it('rejects invalid artwork replacement payloads before writing KV', async () => {
  const token = await createToken()
  let putCalled = false
  const env = {
    ...createEnv(),
    DATA_KV: {
      ...createEnv().DATA_KV,
      async put() { putCalled = true },
    },
  }

  const { response, body } = await fetchJson('/api/artworks', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify([{ id: 'bad', category: 'unknown' }]),
  }, env)

  expect(response.status).toBe(400)
  expect(body).toEqual({ error: 'Invalid payload' })
  expect(putCalled).toBe(false)
})
```

- [ ] **Step 2: Run Worker test and verify it fails**

Run: `npx vitest run worker/index.test.ts`

Expected: FAIL because Worker currently only checks arrays for those routes.

- [ ] **Step 3: Parse every JSON route body with shared contracts**

Validate auth, portfolio list replacements, content/assets upserts, document replacement, folder replacement/patches, document-folder and image-folder membership payloads, image metadata patches, upload `folders`, and upload `dimensions`.

- [ ] **Step 4: Run Worker test and verify it passes**

Run: `npx vitest run worker/index.test.ts`

Expected: PASS.

## Task 5: Full Verification

**Files:**
- No new files.

- [ ] **Step 1: Run all required checks**

```bash
npm test
npx tsc --noEmit
npx tsc --noEmit -p worker/tsconfig.json
npm run build
npm run build:admin
npm run build:docs
npx wrangler deploy --dry-run --config worker/wrangler.toml
```

- [ ] **Step 2: Review changed files for UI drift**

Run: `git diff -- src/admin/styles src/styles src/admin/components src/components src/docs src/pages`

Expected: no CSS, class name, page layout, or visible copy changes from this contracts phase.

- [ ] **Step 3: Leave work uncommitted for local zip workflow**

Do not create a PR. Do not commit unless the user explicitly asks. Preserve git author config as `lum <hello@lum.bio>`.

## Self-Review

- Spec coverage: The plan covers Valibot installation, shared contracts, frontend/backend shared types, all Worker JSON payload boundaries, no UI redesign, and full verification.
- Placeholder scan: The plan contains no `TBD`, `TODO`, `implement later`, or unspecified test steps.
- Type consistency: Type names match the shared files and current admin/Worker API surface.

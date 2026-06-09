# Components

`src/components` is now React-island first. Public page entries use TSX directly and import islands or small mounting seams from this folder.

## Current Shape

| File | Role |
| --- | --- |
| `Header.ts` / `HeaderIsland.tsx` | Mounted site header seam and React implementation. |
| `Footer.ts` / `FooterIsland.tsx` | Mounted site footer seam and React implementation. |
| `Navigation.ts` / `NavigationIsland.tsx` | Navigation singleton seam and React overlay. |
| `BackToTop.ts` / `BackToTopIsland.tsx` | Back-to-top mounted seam and React button. |
| `CarouselIsland.tsx` | React carousel used by portfolio. |
| `MasonryGalleryIsland.tsx` | React masonry gallery used by works/about/portfolio pages. |
| `EmbedsGridIsland.tsx` | React embed grid used by works/portfolio pages. |
| `WorkProcessSectionIsland.tsx` / `WorkProcessViewIsland.tsx` | React 3D work-process cards and layer slider used by public pages. |
| `DocumentPageIsland.tsx` / `DocumentPage.ts` | React document shell plus compatibility seam used by docs and document pages. |
| `DocumentTOC.ts` | Imperative table-of-contents helper with explicit cleanup. |
| `Lightbox.ts` | Artwork lightbox singleton. |
| `WorkProcessView.ts` | Imperative layered comparison widget retained for admin preview compatibility. |

## Import Pattern

Prefer importing concrete islands directly:

```tsx
import { MasonryGalleryIsland } from '../components/MasonryGalleryIsland.tsx'
import { EmbedsGridIsland } from '../components/EmbedsGridIsland.tsx'
```

Use mount seams only for app chrome or compatibility boundaries:

```ts
import { mountHeader } from '../components/Header.ts'
import { mountFooter } from '../components/Footer.ts'
```

The barrel file `src/components/index.ts` is kept for stable public exports, but new code should prefer direct imports so dependencies stay obvious.

## Lifecycle Rules

- React islands own their event listeners through React effects.
- Mount seams must return or perform cleanup when they create a React root.
- Imperative helpers that attach listeners (`DocumentTOC`, `WorkProcessView`, `Lightbox`) need explicit lifecycle tests before behavior changes.
- Page entries should not rebuild full DOM trees with `document.createElement`; they should compose React islands or use a narrow seam such as `renderDocumentPageContent()`.

## Retired Factories

The old DOM factory helpers for buttons, hero sections, tag groups, social rows, contact rows, dividers, page shells, and cover backgrounds were removed after page entries moved to TSX. Equivalent markup now lives in page components or React islands where it can be type-checked and updated through React state.

/**
 * Components — Barrel Export
 * ─────────────────────────────────────────────────────────────────────────────
 * Re-exports the public component seams used by page entries and docs.
 */

// ── Mounted app chrome ────────────────────────────────────────────────────────
export { mountHeader, hideHeader, showHeader } from './Header.ts'
export { mountFooter, hideFooter, showFooter } from './Footer.ts'
export { toggleNavigation, openNavigation, closeNavigation } from './Navigation.ts'
export { mountBackToTop, BackToTop } from './BackToTop.ts'

// ── React islands ────────────────────────────────────────────────────────────
export { CarouselIsland } from './CarouselIsland.tsx'
export { MasonryGalleryIsland } from './MasonryGalleryIsland.tsx'
export { EmbedsGridIsland } from './EmbedsGridIsland.tsx'
export { WorkProcessSectionIsland } from './WorkProcessSectionIsland.tsx'
export { DocumentPageIsland } from './DocumentPageIsland.tsx'

// ── Interactive singletons / document seams ──────────────────────────────────
export { openLightbox, closeLightbox } from './Lightbox.ts'
export { initDocumentPage, renderDocumentMeta, renderDocumentPageContent } from './DocumentPage.ts'
export type { DocumentPageIslandProps } from './DocumentPageIsland.tsx'
export type { DocumentPageCleanup, DocumentPageOptions } from './DocumentPage.ts'
export { DocumentTOC } from './DocumentTOC.ts'
export { WorkProcessView } from './WorkProcessView.ts'
export type { IProcessLayer, IWorkProcessConfig } from './WorkProcessView.ts'

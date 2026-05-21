/**
 * Components — Barrel Export
 * ─────────────────────────────────────────────────────────────────────────────
 * Re-exports all reusable UI building blocks from a single entry point.
 *
 * Usage:
 *   import { createButton, createHeroSection, createDivider } from '../components'
 */

// ── Buttons ──────────────────────────────────────────────────────────────────
export {
  createButton,
  createSocialButton,
  createLangToggleButtons,
} from './Button.ts'
export type { ButtonConfig, ButtonVariant } from './Button.ts'

// ── Hero & Cover ─────────────────────────────────────────────────────────────
export { createHeroSection } from './HeroSection.ts'
export type { HeroConfig } from './HeroSection.ts'

export { createCoverBackground } from './CoverBackground.ts'
export type { CoverBackgroundConfig } from './CoverBackground.ts'

// ── Social Links ─────────────────────────────────────────────────────────────
export { createSocialLinks } from './SocialLinks.ts'
export type { SocialLinksConfig, SocialLinkItem } from './SocialLinks.ts'

// ── Tags ─────────────────────────────────────────────────────────────────────
export { createTagGroup } from './TagGroup.ts'
export type { TagGroupConfig } from './TagGroup.ts'

// ── Contact ──────────────────────────────────────────────────────────────────
export { createContactMethod } from './ContactMethod.ts'
export type { ContactMethodConfig } from './ContactMethod.ts'

// ── Layout ───────────────────────────────────────────────────────────────────
export { createDivider } from './Divider.ts'
export { createPageShell } from './PageShell.ts'
export type { PageShellConfig } from './PageShell.ts'

// ── Legacy (keep existing named exports working) ─────────────────────────────
export { mountHeader, hideHeader, showHeader } from './Header.ts'
export { mountFooter, hideFooter, showFooter } from './Footer.ts'
export { toggleNavigation, openNavigation, closeNavigation } from './Navigation.ts'
export { mountBackToTop, BackToTop } from './BackToTop.ts'
export { mountCarousel } from './Carousel.ts'
export { openLightbox, closeLightbox } from './Lightbox.ts'
export { mountMasonryGallery } from './MasonryGallery.ts'
export { mountEmbedsGrid } from './EmbedsGrid.ts'
export { initDocumentPage, renderDocumentMeta } from './DocumentPage.ts'
export type { DocumentPageOptions } from './DocumentPage.ts'
export { DocumentTOC } from './DocumentTOC.ts'
export { WorkProcessView } from './WorkProcessView.ts'

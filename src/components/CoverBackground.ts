/**
 * CoverBackground — Full-width Background Section
 * ─────────────────────────────────────────────────────────────────────────────
 * Renders a full-width section with a background image + dark overlay,
 * containing centered content. Used for platform links and featured sections.
 *
 * Usage:
 *   import { createCoverBackground } from '../components/CoverBackground.ts'
 *   const section = createCoverBackground({
 *     backgroundImage: bgUrl,
 *     content: myInnerElement,
 *   })
 *   parent.appendChild(section)
 */

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

export interface CoverBackgroundConfig {
  /** Background image URL */
  backgroundImage: string
  /** Inner content element */
  content: HTMLElement
  /** Overlay color (default: rgba(7, 7, 7, 0.75)) */
  overlay?: string
  /** CSS class for the section */
  className?: string
  /** CSS class for the inner wrapper */
  innerClassName?: string
}

// ══════════════════════════════════════════════════════════════════════════════
// Factory
// ══════════════════════════════════════════════════════════════════════════════

export function createCoverBackground(config: CoverBackgroundConfig): HTMLElement {
  const { backgroundImage, content, overlay, className, innerClassName } = config

  const section = document.createElement('section')
  section.className = className ?? 'cover-bg-section'

  const overlayColor = overlay ?? 'rgba(7, 7, 7, 0.75)'
  section.style.background = `linear-gradient(${overlayColor}, ${overlayColor}), url(${backgroundImage}) center / cover no-repeat`

  const inner = document.createElement('div')
  inner.className = innerClassName ?? 'cover-bg-inner'
  inner.appendChild(content)

  section.appendChild(inner)
  return section
}

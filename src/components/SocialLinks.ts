/**
 * SocialLinks — Social Media Icon Row
 * ─────────────────────────────────────────────────────────────────────────────
 * Renders a horizontal row of icon-only social media buttons.
 *
 * Usage:
 *   import { createSocialLinks } from '../components/SocialLinks.ts'
 *   const row = createSocialLinks([
 *     { href: 'https://x.com/...', label: 'Twitter' },
 *     { href: 'https://github.com/...', label: 'GitHub' },
 *   ])
 *   parent.appendChild(row)
 */

import { createSocialButton } from './Button.ts'
import { getPlatformIcon } from '../utils/platform.ts'

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

export interface SocialLinkItem {
  href: string
  label: string
  /** Override auto-detected icon. Falls back to getPlatformIcon(href). */
  iconClass?: string
}

export interface SocialLinksConfig {
  links: SocialLinkItem[]
  /** CSS class for the wrapper row */
  className?: string
}

// ══════════════════════════════════════════════════════════════════════════════
// Factory
// ══════════════════════════════════════════════════════════════════════════════

export function createSocialLinks(config: SocialLinksConfig): HTMLElement {
  const { links, className } = config

  const row = document.createElement('div')
  row.className = className ?? 'social-links-row'

  links.forEach(item => {
    const icon = item.iconClass ?? getPlatformIcon(item.href)
    const btn = createSocialButton(item.href, icon, item.label)
    btn.classList.add('social-link-item')
    row.appendChild(btn)
  })

  return row
}

/**
 * HeroSection — Page Hero / Cover Component
 * ─────────────────────────────────────────────────────────────────────────────
 * Renders a centered hero block with eyebrow, title, optional subtitle,
 * and optional action buttons. Supports background image with overlay.
 *
 * Usage:
 *   import { createHeroSection } from '../components/HeroSection.ts'
 *   const hero = createHeroSection({ eyebrow: 'ABOUT', title: 'Hello World' })
 *   parent.appendChild(hero)
 */

import type { ButtonConfig } from './Button.ts'
import { createButton } from './Button.ts'

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

export interface HeroConfig {
  /** Small uppercase eyebrow text above the title */
  eyebrow?: string
  /** Main heading (supports inline HTML like <span>) */
  title: string
  /** Optional subtitle / description paragraph */
  subtitle?: string
  /** Optional action buttons rendered below the subtitle */
  actions?: ButtonConfig[]
  /** CSS class for the hero wrapper */
  className?: string
  /** Optional background image URL */
  backgroundImage?: string
  /** Background overlay color (defaults to semi-transparent dark) */
  backgroundOverlay?: string
  /** Whether background is fixed (parallax-like) */
  backgroundFixed?: boolean
  /** HTML heading level (default: h1) */
  headingLevel?: 'h1' | 'h2'
  /** Optional avatar image URL (rendered before title) */
  avatarSrc?: string
  /** Avatar alt text */
  avatarAlt?: string
  /** Optional social links row after actions */
  socialButtons?: HTMLAnchorElement[]
  /** Optional extra content appended at end */
  extra?: HTMLElement
}

// ══════════════════════════════════════════════════════════════════════════════
// Factory
// ══════════════════════════════════════════════════════════════════════════════

export function createHeroSection(config: HeroConfig): HTMLElement {
  const {
    eyebrow, title, subtitle, actions, className,
    backgroundImage, backgroundOverlay, backgroundFixed,
    headingLevel = 'h1', avatarSrc, avatarAlt,
    socialButtons, extra,
  } = config

  const wrapper = document.createElement('div')
  wrapper.className = 'hero-section'
  if (className) wrapper.classList.add(className)

  // Background
  if (backgroundImage) {
    const overlay = backgroundOverlay ?? 'rgba(7, 7, 7, 0.75)'
    wrapper.style.background = `linear-gradient(${overlay}, ${overlay}), url(${backgroundImage}) center / cover no-repeat`
    if (backgroundFixed) {
      wrapper.style.backgroundAttachment = 'fixed'
    }
  }

  const inner = document.createElement('div')
  inner.className = 'hero-section-inner'

  // Avatar (optional)
  if (avatarSrc) {
    const avatarWrap = document.createElement('div')
    avatarWrap.className = 'hero-avatar-wrap'
    const img = document.createElement('img')
    img.className = 'hero-avatar'
    img.src = avatarSrc
    img.alt = avatarAlt ?? ''
    img.loading = 'lazy'

    const fallback = document.createElement('div')
    fallback.className = 'hero-avatar-fallback'
    fallback.innerHTML = '<i class="fa-solid fa-user" aria-hidden="true"></i>'
    img.addEventListener('error', () => {
      img.style.display = 'none'
      fallback.style.display = 'flex'
    })

    avatarWrap.append(img, fallback)
    inner.appendChild(avatarWrap)
  }

  // Text block
  const textBlock = document.createElement('div')
  textBlock.className = 'hero-text-block'

  if (eyebrow) {
    const el = document.createElement('p')
    el.className = 'page-eyebrow'
    el.textContent = eyebrow
    textBlock.appendChild(el)
  }

  const heading = document.createElement(headingLevel)
  heading.className = 'page-title'
  heading.innerHTML = title
  textBlock.appendChild(heading)

  if (subtitle) {
    const el = document.createElement('p')
    el.className = 'hero-subtitle'
    el.textContent = subtitle
    textBlock.appendChild(el)
  }

  inner.appendChild(textBlock)

  // Action buttons
  if (actions && actions.length > 0) {
    const btnGroup = document.createElement('div')
    btnGroup.className = 'page-cta-group'
    actions.forEach(a => btnGroup.appendChild(createButton(a)))
    inner.appendChild(btnGroup)
  }

  // Social buttons
  if (socialButtons && socialButtons.length > 0) {
    const socialRow = document.createElement('div')
    socialRow.className = 'hero-social-icons'
    socialButtons.forEach(b => socialRow.appendChild(b))
    inner.appendChild(socialRow)
  }

  // Extra
  if (extra) {
    inner.appendChild(extra)
  }

  wrapper.appendChild(inner)
  return wrapper
}

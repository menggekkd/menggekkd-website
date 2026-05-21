/**
 * Button — Universal Button Component
 * ─────────────────────────────────────────────────────────────────────────────
 * A single, data-driven button factory supporting all visual variants.
 *
 * Variants:  'primary' | 'ghost' | 'icon-only' | 'icon-label' | 'lang-toggle'
 *
 * Usage:
 *   import { createButton } from '../components/Button.ts'
 *   const btn = createButton({ variant: 'primary', label: 'Click Me', href: '/page' })
 *   parent.appendChild(btn)
 */

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

export type ButtonVariant = 'primary' | 'ghost' | 'icon-only' | 'icon-label' | 'lang-toggle'

export interface ButtonConfig {
  /** Visual variant */
  variant: ButtonVariant
  /** Text label (ignored for icon-only) */
  label?: string
  /** FontAwesome icon class (e.g. 'fa-solid fa-envelope') */
  iconClass?: string
  /** Href — if provided, renders <a>; otherwise <button> */
  href?: string
  /** Open link in new tab */
  external?: boolean
  /** Element id attribute */
  id?: string
  /** CSS class to append (in addition to variant class) */
  className?: string
  /** Click handler (for <button> elements) */
  onClick?: (e: Event) => void
  /** Accessible label */
  ariaLabel?: string
  /** Data attributes */
  dataAttrs?: Record<string, string>
  /** Whether this is the active lang toggle */
  active?: boolean
}

// ══════════════════════════════════════════════════════════════════════════════
// CSS Class Map
// ══════════════════════════════════════════════════════════════════════════════

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  'primary':     'btn-primary',
  'ghost':       'btn-ghost',
  'icon-only':   'btn-icon-only',
  'icon-label':  'btn-icon-label',
  'lang-toggle': 'btn-lang-toggle',
}

// ══════════════════════════════════════════════════════════════════════════════
// Factory
// ══════════════════════════════════════════════════════════════════════════════

export function createButton(config: ButtonConfig): HTMLAnchorElement | HTMLButtonElement {
  const { variant, label, iconClass, href, external, id, className, onClick, ariaLabel, dataAttrs, active } = config

  const isLink = !!href
  const el = document.createElement(isLink ? 'a' : 'button') as HTMLAnchorElement | HTMLButtonElement

  // Base class
  el.className = VARIANT_CLASS[variant]
  if (className) el.classList.add(className)
  if (variant === 'lang-toggle' && active) el.classList.add('active')

  // Id
  if (id) el.id = id

  // Href
  if (isLink) {
    (el as HTMLAnchorElement).href = href!
    if (external) {
      el.setAttribute('target', '_blank')
      el.setAttribute('rel', 'noopener noreferrer')
    }
  }

  // Click
  if (onClick) {
    el.addEventListener('click', onClick)
  }

  // Aria
  if (ariaLabel) {
    el.setAttribute('aria-label', ariaLabel)
  }

  // Data attrs
  if (dataAttrs) {
    for (const [key, val] of Object.entries(dataAttrs)) {
      el.setAttribute(`data-${key}`, val)
    }
  }

  // Inner content
  el.innerHTML = buildInnerContent(variant, label, iconClass)

  return el
}

function buildInnerContent(variant: ButtonVariant, label?: string, iconClass?: string): string {
  const iconHtml = iconClass ? `<i class="${iconClass}" aria-hidden="true"></i>` : ''

  switch (variant) {
    case 'icon-only':
      return iconHtml
    case 'icon-label':
      return `${iconHtml}<span>${label ?? ''}</span>`
    case 'primary':
    case 'ghost':
      return `${iconHtml} ${label ?? ''}`.trim()
    case 'lang-toggle':
      return label ?? ''
    default:
      return label ?? ''
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// Convenience Helpers
// ══════════════════════════════════════════════════════════════════════════════

/** Create a social icon link (icon-only variant) */
export function createSocialButton(href: string, iconClass: string, label: string): HTMLAnchorElement {
  return createButton({
    variant: 'icon-only',
    iconClass,
    href,
    external: true,
    ariaLabel: label,
    className: 'social-link-btn',
  }) as HTMLAnchorElement
}

/** Create a pair of language toggle buttons (EN / 中文) */
export function createLangToggleButtons(
  currentLang: 'en' | 'zh',
  onToggle: (lang: 'en' | 'zh') => void
): [HTMLButtonElement, HTMLButtonElement] {
  const enBtn = createButton({
    variant: 'lang-toggle',
    label: 'EN',
    active: currentLang === 'en',
    ariaLabel: 'English',
    onClick: () => onToggle('en'),
  }) as HTMLButtonElement

  const zhBtn = createButton({
    variant: 'lang-toggle',
    label: '中',
    active: currentLang === 'zh',
    ariaLabel: '中文',
    onClick: () => onToggle('zh'),
  }) as HTMLButtonElement

  return [enBtn, zhBtn]
}

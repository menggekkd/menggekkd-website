/**
 * ContactMethod — Contact Info Row
 * ─────────────────────────────────────────────────────────────────────────────
 * Renders a single contact method row: icon (left) + label/value (center) +
 * optional action button (right).
 *
 * Usage:
 *   import { createContactMethod } from '../components/ContactMethod.ts'
 *   const row = createContactMethod({
 *     iconClass: 'fa-solid fa-envelope',
 *     label: 'Email',
 *     value: 'Click to reveal',
 *     action: revealBtn,
 *   })
 *   parent.appendChild(row)
 */

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

export interface ContactMethodConfig {
  /** FontAwesome icon class */
  iconClass: string
  /** Label text (e.g. "Email", "Bilibili") */
  label: string
  /** Value / description text */
  value: string
  /** Optional extra element appended after value (e.g. reveal button) */
  action?: HTMLElement
  /** Optional click handler to make entire row clickable */
  onClick?: () => void
  /** Optional href to make entire row a link */
  href?: string
  /** Extra CSS class */
  className?: string
}

// ══════════════════════════════════════════════════════════════════════════════
// Factory
// ══════════════════════════════════════════════════════════════════════════════

export function createContactMethod(config: ContactMethodConfig): HTMLElement {
  const { iconClass, label, value, action, onClick, href, className } = config

  const row = document.createElement('div')
  row.className = 'contact-method'
  if (className) row.classList.add(className)

  // Icon
  const icon = document.createElement('div')
  icon.className = 'contact-method-icon'
  icon.innerHTML = `<i class="${iconClass}" aria-hidden="true"></i>`
  row.appendChild(icon)

  // Info
  const info = document.createElement('div')
  info.className = 'contact-method-info'

  const lbl = document.createElement('p')
  lbl.className = 'contact-method-label'
  lbl.textContent = label

  const val = document.createElement('p')
  val.className = 'contact-method-value'
  val.textContent = value

  info.append(lbl, val)
  row.appendChild(info)

  // Optional action button
  if (action) {
    const actionWrap = document.createElement('div')
    actionWrap.className = 'contact-method-action'
    actionWrap.appendChild(action)
    row.appendChild(actionWrap)
  }

  // Make row clickable
  if (onClick || href) {
    row.classList.add('contact-method--clickable')
    row.setAttribute('tabindex', '0')
    row.setAttribute('role', 'button')

    if (href) {
      row.addEventListener('click', () => {
        window.open(href, '_blank', 'noopener noreferrer')
      })
    } else if (onClick) {
      row.addEventListener('click', onClick)
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick()
        }
      })
    }
  }

  return row
}

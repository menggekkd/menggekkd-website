/**
 * Divider — Section Divider Component
 * ─────────────────────────────────────────────────────────────────────────────
 * Simple horizontal divider. The ONLY element allowed to use a visible line.
 *
 * Usage:
 *   import { createDivider } from '../components/Divider.ts'
 *   parent.appendChild(createDivider())
 *   parent.appendChild(createDivider('my-wide-divider'))
 */

export function createDivider(className?: string): HTMLElement {
  const el = document.createElement('div')
  el.className = 'page-divider'
  if (className) el.classList.add(className)
  return el
}

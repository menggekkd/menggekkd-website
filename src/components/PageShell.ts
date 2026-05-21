/**
 * PageShell — Page Wrapper Container
 * ─────────────────────────────────────────────────────────────────────────────
 * Creates the outer shell for content pages with configurable max-width.
 *
 * Usage:
 *   import { createPageShell } from '../components/PageShell.ts'
 *   const shell = createPageShell({ maxWidth: 760 })
 *   shell.appendChild(myContent)
 *   app.appendChild(shell)
 */

// ══════════════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════════════

export interface PageShellConfig {
  /** Max width in px (default: 760 for prose, 1200 for full) */
  maxWidth?: number
  /** CSS class name override (default: 'page-shell') */
  className?: string
  /** Vertical gap between children (default: var(--space-6)) */
  gap?: string
}

// ══════════════════════════════════════════════════════════════════════════════
// Factory
// ══════════════════════════════════════════════════════════════════════════════

export function createPageShell(config: PageShellConfig = {}): HTMLElement {
  const { maxWidth, className, gap } = config

  const shell = document.createElement('div')
  shell.className = className ?? 'page-shell'

  if (maxWidth) {
    shell.style.maxWidth = `${maxWidth}px`
  }
  if (gap) {
    shell.style.gap = gap
  }

  return shell
}

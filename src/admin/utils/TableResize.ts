/**
 * TableColumnResize — Drag-to-resize table columns (Finder-style)
 * ─────────────────────────────────────────────────────────────────────────────
 * Uses <colgroup>/<col> elements authoritative under table-layout:fixed.
 *
 * Perf optimisations:
 *   • rAF-throttled hover — avoids reflow at input-event rate (120+ Hz)
 *   • Dirty-checking — only touches DOM when hovered column / edge-state changes
 *   • Cached totalWidth — no per-frame cols.forEach() during drag
 *   • Read-then-write — all getBoundingClientRect calls batched before style writes
 *
 * Usage:
 *   import { makeColumnsResizable } from '../utils/TableResize.ts'
 *   makeColumnsResizable(document.querySelector('.admin-table')!)
 */

export function makeColumnsResizable(table: HTMLTableElement): void {
  const ths = table.querySelectorAll<HTMLTableCellElement>('th')
  if (ths.length === 0) return

  // ── colgroup (authoritative widths under table-layout:fixed) ──────────
  let colgroup = table.querySelector<HTMLTableColElement>('colgroup')
  if (!colgroup) {
    colgroup = document.createElement('colgroup')
    table.prepend(colgroup)
  }
  while ((colgroup.querySelectorAll('col').length) < ths.length) {
    colgroup.appendChild(document.createElement('col'))
  }
  const cols = colgroup.querySelectorAll<HTMLTableColElement>('col')

  // ── Inject resize handles ────────────────────────────────────────────
  ths.forEach(th => {
    if (th.querySelector('.admin-col-handle')) return
    const handle = document.createElement('div')
    handle.className = 'admin-col-handle'
    th.appendChild(handle)
  })

  // ── Pre-compute th → colIndex map (avoids indexOf on every mousedown) ──
  const thIndex = new Map<HTMLTableCellElement, number>()
  ths.forEach((th, i) => thIndex.set(th, i))

  // ══════════════════════════════════════════════════════════════════════
  // Hover state (rAF-throttled + dirty-checked)
  // ══════════════════════════════════════════════════════════════════════
  let hoveredTh: HTMLTableCellElement | null = null
  let hoverOnEdge = false
  let hoverRaf = 0

  function applyHoverState(th: HTMLTableCellElement | null, onEdge: boolean): void {
    // Dirty check — only mutate DOM when state actually changed
    if (th === hoveredTh && onEdge === hoverOnEdge) return

    // Remove old
    if (hoveredTh && hoverOnEdge) hoveredTh.classList.remove('admin-hover-handle')
    // Add new
    if (th && onEdge) th.classList.add('admin-hover-handle')

    hoveredTh = th
    hoverOnEdge = onEdge
  }

  function flushHover(clientX: number, clientY: number): void {
    // Expensive reflow reads batched in one microtick
    const th = findThAt(clientX, clientY)
    if (!th) { applyHoverState(null, false); return }

    const rect = th.getBoundingClientRect()
    const onEdge = clientX > rect.right - 10 && clientX < rect.right + 4
    applyHoverState(th, onEdge)
  }

  /** FAST hit-test using elementFromPoint (avoids getBoundingClientRect loop) */
  function findThAt(x: number, y: number): HTMLTableCellElement | null {
    // We need to temporarily hide the handle divs so they don't intercept
    const el = document.elementFromPoint(x, y)
    if (!el) return null
    // Walk up; the th is either el itself or a parent
    return (el as HTMLElement).closest<HTMLTableCellElement>('th')
  }

  table.addEventListener('mousemove', (e) => {
    if (hoverRaf) return // already scheduled
    const cx = e.clientX, cy = e.clientY
    hoverRaf = requestAnimationFrame(() => {
      hoverRaf = 0
      flushHover(cx, cy)
    })
  }, { passive: true })

  table.addEventListener('mouseleave', () => {
    if (hoverRaf) { cancelAnimationFrame(hoverRaf); hoverRaf = 0 }
    applyHoverState(null, false)
  })

  // ══════════════════════════════════════════════════════════════════════
  // Resize drag
  // ══════════════════════════════════════════════════════════════════════
  let resizing: {
    col: HTMLTableColElement
    startX: number
    startWidth: number
    cachedTotal: number   // avoids per-frame recalc
  } | null = null

  table.addEventListener('mousedown', (e) => {
    const th = (e.target as HTMLElement).closest<HTMLTableCellElement>('th')
    if (!th) return
    const rect = th.getBoundingClientRect()
    if (e.clientX <= rect.right - 10) return

    e.preventDefault()
    th.classList.add('resizing')
    table.classList.add('resizing')
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'

    // ── Phase 1: READ all widths (batch reflow reads) ──
    const widths: number[] = []
    ths.forEach(t => widths.push(t.getBoundingClientRect().width))

    // ── Phase 2: WRITE — lock cols + table (no interleaved reads) ──
    let totalWidth = 0
    widths.forEach((w, i) => {
      cols[i].style.width = w + 'px'
      totalWidth += w
    })
    table.style.width = totalWidth + 'px'
    table.style.minWidth = totalWidth + 'px'

    const colIdx = thIndex.get(th)!
    const targetCol = cols[colIdx]
    resizing = { col: targetCol, startX: e.clientX, startWidth: rect.width, cachedTotal: totalWidth }

    const onMove = (ev: MouseEvent) => {
      if (!resizing) return
      const newWidth = Math.max(44, resizing.startWidth + (ev.clientX - resizing.startX))
      resizing.col.style.width = newWidth + 'px'
      // Use cached total + delta instead of iterating all cols
      const newTotal = resizing.cachedTotal + (newWidth - resizing.startWidth)
      table.style.width = newTotal + 'px'
      table.style.minWidth = newTotal + 'px'
    }

    const onUp = () => {
      if (resizing) {
        th.classList.remove('resizing')
        table.classList.remove('resizing')
        resizing = null
      }
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }

    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  })
}

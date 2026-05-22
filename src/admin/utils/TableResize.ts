/**
 * TableColumnResize — Drag-to-resize table columns (Finder-style)
 * ─────────────────────────────────────────────────────────────────────────────
 * Uses <colgroup>/<col> elements which are authoritative under table-layout:fixed.
 *
 * Usage:
 *   import { makeColumnsResizable } from '../utils/TableResize.ts'
 *   makeColumnsResizable(document.querySelector('.admin-table')!)
 */

export function makeColumnsResizable(table: HTMLTableElement): void {
  const ths = table.querySelectorAll<HTMLTableCellElement>('th')
  if (ths.length === 0) return

  // ── Set up colgroup (authoritative widths under table-layout:fixed) ──
  let colgroup = table.querySelector<HTMLTableColElement>('colgroup')
  if (!colgroup) {
    colgroup = document.createElement('colgroup')
    table.prepend(colgroup)
  }
  // Ensure there is a <col> per column
  while ((colgroup.querySelectorAll('col').length) < ths.length) {
    colgroup.appendChild(document.createElement('col'))
  }
  const cols = colgroup.querySelectorAll<HTMLTableColElement>('col')

  // ── Inject resize handles ────────────────────────────────────────────────
  ths.forEach(th => {
    if (th.querySelector('.admin-col-handle')) return
    const handle = document.createElement('div')
    handle.className = 'admin-col-handle'
    th.appendChild(handle)
  })

  let resizing: { col: HTMLTableColElement; startX: number; startWidth: number } | null = null

  // ── Hover detection ──────────────────────────────────────────────────────
  table.addEventListener('mousemove', (e) => {
    const th = (e.target as HTMLElement).closest<HTMLTableCellElement>('th')
    ths.forEach(t => t.classList.remove('admin-hover-handle'))
    if (!th) return
    const rect = th.getBoundingClientRect()
    if (e.clientX > rect.right - 10 && e.clientX < rect.right + 4) {
      th.classList.add('admin-hover-handle')
    }
  })

  table.addEventListener('mouseleave', () => {
    ths.forEach(t => t.classList.remove('admin-hover-handle'))
  })

  // ── Resize drag ──────────────────────────────────────────────────────────
  table.addEventListener('mousedown', (e) => {
    const th = (e.target as HTMLElement).closest<HTMLTableCellElement>('th')
    if (!th) return
    const rect = th.getBoundingClientRect()
    if (e.clientX <= rect.right - 10) return

    e.preventDefault()
    th.classList.add('resizing')
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'

    // Lock every column via <col> widths (authoritative under table-layout:fixed)
    const allThs = Array.from(table.querySelectorAll<HTMLTableCellElement>('th'))
    const colIdx = allThs.indexOf(th)
    let totalWidth = 0
    allThs.forEach((t, i) => {
      const w = t.getBoundingClientRect().width
      cols[i].style.width = w + 'px'
      totalWidth += w
    })

    // Lock table width so columns cannot auto-expand to fill container
    table.style.width = totalWidth + 'px'
    table.style.minWidth = totalWidth + 'px'

    const targetCol = cols[colIdx]
    resizing = { col: targetCol, startX: e.clientX, startWidth: rect.width }

    const onMove = (ev: MouseEvent) => {
      if (!resizing) return
      const newWidth = Math.max(44, resizing.startWidth + (ev.clientX - resizing.startX))
      resizing.col.style.width = newWidth + 'px'
      // Recalculate table total width
      let newTotal = 0
      cols.forEach(c => { newTotal += parseFloat(c.style.width) || 0 })
      table.style.width = newTotal + 'px'
      table.style.minWidth = newTotal + 'px'
    }

    const onUp = () => {
      if (resizing) {
        th.classList.remove('resizing')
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

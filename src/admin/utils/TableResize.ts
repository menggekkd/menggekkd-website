/**
 * TableColumnResize — Drag-to-resize table columns (Finder-style)
 * ─────────────────────────────────────────────────────────────────────────────
 * Usage:
 *   import { makeColumnsResizable } from '../utils/TableResize.ts'
 *   makeColumnsResizable(document.querySelector('.admin-table')!)
 */

export function makeColumnsResizable(table: HTMLTableElement): void {
  const ths = table.querySelectorAll<HTMLTableCellElement>('th')
  if (ths.length === 0) return

  let resizing: { th: HTMLTableCellElement; startX: number; startWidth: number } | null = null

  table.addEventListener('mousedown', (e) => {
    const target = e.target as HTMLElement
    if (target.tagName !== 'TH') return

    const th = target as HTMLTableCellElement
    const rect = th.getBoundingClientRect()
    const handleWidth = 8
    const isRightEdge = e.clientX > rect.right - handleWidth

    if (!isRightEdge) return

    e.preventDefault()
    th.classList.add('resizing')
    resizing = { th, startX: e.clientX, startWidth: rect.width }

    const onMove = (ev: MouseEvent) => {
      if (!resizing) return
      const delta = ev.clientX - resizing.startX
      const newWidth = Math.max(60, resizing.startWidth + delta)
      resizing.th.style.width = newWidth + 'px'
      resizing.th.style.minWidth = newWidth + 'px'
    }

    const onUp = () => {
      if (resizing) {
        resizing.th.classList.remove('resizing')
        resizing = null
      }
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }

    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  })
}

/**
 * ContextMenu — Lightweight right-click context menu
 * ─────────────────────────────────────────────────────────────────────────────
 * Usage:
 *   const menu = createContextMenu()
 *   element.addEventListener('contextmenu', (e) => {
 *     e.preventDefault()
 *     menu.show(e.clientX, e.clientY, [
 *       { label: 'Rename', icon: 'fa-pen', action: () => rename() },
 *       { label: 'Delete', icon: 'fa-trash', danger: true, action: () => del() },
 *       { type: 'divider' },
 *       { label: 'Properties', icon: 'fa-circle-info', action: () => info() },
 *     ])
 *   })
 */

export interface MenuItem {
  type?: 'item' | 'divider'
  label?: string
  icon?: string
  danger?: boolean
  disabled?: boolean
  keepOpen?: boolean    // don't dismiss parent menu when clicked
  action?: () => void
}

const activeMenus = new Set<HTMLElement>()

export function createContextMenu() {
  return {
    show(x: number, y: number, items: MenuItem[]): void {
      // Defer so the triggering event doesn't immediately dismiss
      requestAnimationFrame(() => {
        const menu = buildMenu(items)
        if (!menu) return

        menu.style.left = '0px'
        menu.style.top = '0px'
        menu.style.visibility = 'hidden'
        document.body.appendChild(menu)

        const mw = menu.offsetWidth
        const mh = menu.offsetHeight
        const vw = window.innerWidth
        const vh = window.innerHeight

        menu.style.left = (x + mw > vw ? x - mw : x) + 'px'
        menu.style.top = (y + mh > vh ? y - mh : y) + 'px'
        menu.style.visibility = ''

        activeMenus.add(menu)
      })
    },

    dismiss,
    dismissAll: dismiss,
  }
}

function buildMenu(items: MenuItem[]): HTMLElement | null {
  if (items.length === 0) return null

  const menu = document.createElement('div')
  menu.className = 'admin-context-menu'
  menu.setAttribute('role', 'menu')

  for (const item of items) {
    if (item.type === 'divider') {
      const div = document.createElement('div')
      div.className = 'admin-context-divider'
      menu.appendChild(div)
      continue
    }

    const btn = document.createElement('button')
    btn.className = 'admin-context-item'
    if (item.danger) btn.classList.add('danger')
    if (item.disabled) btn.classList.add('disabled')
    btn.setAttribute('role', 'menuitem')

    if (item.icon) {
      const icon = document.createElement('i')
      icon.className = `fa-solid ${item.icon}`
      btn.appendChild(icon)
    }
    if (item.label) {
      const span = document.createElement('span')
      span.textContent = item.label
      btn.appendChild(span)
    }

    if (!item.disabled && item.action) {
      btn.addEventListener('click', () => {
        item.action!()
        if (!item.keepOpen) dismiss()
      })
    }

    menu.appendChild(btn)
  }

  return menu
}

export function dismiss(): void {
  for (const m of activeMenus) m.remove()
  activeMenus.clear()
}

// Global click-to-dismiss (skip clicks inside any active menu)
document.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('.admin-context-menu')) return
  dismiss()
})
document.addEventListener('scroll', dismiss, { passive: true })
document.addEventListener('contextmenu', (e) => {
  // Don't dismiss on right-click (so sub-menus can work)
  if (!(e.target as HTMLElement).closest('.admin-context-menu')) dismiss()
})

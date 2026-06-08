import { useImperativeHandle, useState, type ReactElement, type Ref } from 'react'
import { flushSync } from 'react-dom'
import type { MenuItem } from '../components/ContextMenu.ts'

interface ActiveMenu {
  id: number
  x: number
  y: number
  items: MenuItem[]
}

export interface AdminContextMenuHostHandle {
  dismiss: () => void
  show: (x: number, y: number, items: MenuItem[]) => void
}

interface AdminContextMenuHostProps {
  ref?: Ref<AdminContextMenuHostHandle>
}

export function AdminContextMenuHost({ ref }: AdminContextMenuHostProps): ReactElement {
  const [menus, setMenus] = useState<ActiveMenu[]>([])

  useImperativeHandle(ref, () => ({
    dismiss: () => setMenus([]),
    show: (x, y, items) => {
      if (items.length === 0) return
      setMenus(value => [...value, { id: Date.now() + Math.floor(Math.random() * 1000), x, y, items }])
    },
  }))

  function dismiss(): void {
    setMenus([])
  }

  return (
    <div data-react-island="admin-context-menu">
      {menus.map(menu => (
        <div
          className="admin-context-menu"
          key={menu.id}
          role="menu"
          style={{ left: menu.x, top: menu.y }}
        >
          {menu.items.map((item, index) => {
            if (item.type === 'divider') {
              return <div className="admin-context-divider" key={`divider-${index}`} />
            }

            return (
              <button
                className={`admin-context-item${item.danger ? ' danger' : ''}${item.disabled ? ' disabled' : ''}`}
                key={`${item.label || 'item'}-${index}`}
                role="menuitem"
                type="button"
                onClick={() => {
                  if (item.disabled) return
                  item.action?.()
                  if (!item.keepOpen) flushSync(dismiss)
                }}
              >
                {item.icon ? <i className={`fa-solid ${item.icon}`} /> : null}
                {item.label ? <span>{item.label}</span> : null}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

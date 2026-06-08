// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createContextMenu } from './ContextMenu.ts'

function click(element: Element | null): void {
  expect(element).toBeInstanceOf(HTMLElement)
  ;(element as HTMLElement).click()
}

describe('createContextMenu React island compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0)
      return 1
    })
  })

  it('renders menu items through a React island and dispatches item actions', () => {
    const rename = vi.fn()
    const remove = vi.fn()
    const menu = createContextMenu()

    menu.show(12, 24, [
      { label: 'Rename', icon: 'fa-pen', action: rename },
      { type: 'divider' },
      { label: 'Delete', icon: 'fa-trash', danger: true, action: remove },
    ])

    expect(document.querySelector('[data-react-island="admin-context-menu"]')).toBeInstanceOf(HTMLElement)
    expect(document.querySelector('.admin-context-menu')).toBeInstanceOf(HTMLElement)
    expect(document.body.textContent).toContain('Rename')
    expect(document.querySelector('.admin-context-divider')).toBeInstanceOf(HTMLElement)

    click(document.querySelector('.admin-context-item'))

    expect(rename).toHaveBeenCalledTimes(1)
    expect(document.querySelector('.admin-context-menu')).toBeNull()
  })

  it('keeps a menu open for keepOpen items and supports explicit dismiss', () => {
    const action = vi.fn()
    const menu = createContextMenu()

    menu.show(0, 0, [{ label: 'Add to Folder', keepOpen: true, action }])
    click(document.querySelector('.admin-context-item'))

    expect(action).toHaveBeenCalledTimes(1)
    expect(document.querySelector('.admin-context-menu')).toBeInstanceOf(HTMLElement)

    menu.dismiss()
    expect(document.querySelector('.admin-context-menu')).toBeNull()
  })
})

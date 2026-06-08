// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { showToast } from './Toast.ts'

describe('showToast React island compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    vi.useFakeTimers()
  })

  it('mounts toast messages through a React island and removes them after transition', () => {
    showToast('Saved changes', 'success')

    const island = document.querySelector('[data-react-island="admin-toast"]')
    expect(island).toBeInstanceOf(HTMLElement)
    expect(document.body.textContent).toContain('Saved changes')
    expect(document.querySelector('.admin-toast.success')).toBeInstanceOf(HTMLElement)

    vi.advanceTimersByTime(3000)
    const toast = document.querySelector<HTMLElement>('.admin-toast')
    expect(toast?.classList.contains('admin-toast--exit')).toBe(true)
    toast?.dispatchEvent(new Event('transitionend', { bubbles: true }))

    expect(document.querySelector('.admin-toast')).toBeNull()
    vi.useRealTimers()
  })
})

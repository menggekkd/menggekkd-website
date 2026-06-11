// @vitest-environment jsdom

import { act } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { backToTopConfig } from '../../data/back-to-top.ts'
import { mountBackToTop } from './BackToTop.ts'

function setPath(path: string): void {
  window.history.pushState({}, '', path)
}

function setScrollY(scrollY: number): void {
  Object.defineProperty(window, 'scrollY', {
    configurable: true,
    value: scrollY,
  })
}

describe('BackToTop singleton compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    setPath('/about')
    setScrollY(0)
    vi.restoreAllMocks()
  })

  it('mounts only once on enabled paths', async () => {
    await act(async () => {
      mountBackToTop()
      mountBackToTop()
    })

    expect(document.querySelectorAll('.back-to-top-btn')).toHaveLength(1)
    expect(document.querySelector<HTMLElement>('.back-to-top-btn')?.style.zIndex).toBe(String(backToTopConfig.zIndex))
  })

  it('does not mount on disabled paths', async () => {
    setPath('/privacy-policy')

    await act(async () => {
      mountBackToTop()
    })

    expect(document.querySelector('.back-to-top-btn')).toBeNull()
  })

  it('remounts when the previous singleton host was detached', async () => {
    await act(async () => {
      mountBackToTop()
    })
    expect(document.querySelectorAll('.back-to-top-btn')).toHaveLength(1)

    document.body.innerHTML = ''
    await act(async () => {
      mountBackToTop()
    })

    expect(document.querySelectorAll('.back-to-top-btn')).toHaveLength(1)
  })

  it('shows after the scroll threshold and scrolls back to top on click', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)

    await act(async () => {
      mountBackToTop()
    })
    const button = document.querySelector<HTMLButtonElement>('.back-to-top-btn')
    expect(button).toBeInstanceOf(HTMLButtonElement)
    expect(button?.classList.contains('visible')).toBe(false)

    setScrollY(backToTopConfig.scrollThreshold + 1)
    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })

    expect(button?.classList.contains('visible')).toBe(true)

    button?.click()

    expect(scrollTo).toHaveBeenCalledWith({
      top: 0,
      behavior: 'smooth',
    })
  })
})

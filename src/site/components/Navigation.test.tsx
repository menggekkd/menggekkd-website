// @vitest-environment jsdom

import { act } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { closeNavigation, openNavigation, toggleNavigation } from './Navigation.ts'

const navigationMocks = vi.hoisted(() => ({
  currentLang: 'en' as 'en' | 'zh',
  setLang: vi.fn((lang: 'en' | 'zh') => {
    navigationMocks.currentLang = lang
    window.dispatchEvent(new CustomEvent('language-changed', { detail: { lang } }))
  }),
  navItems: [
    {
      id: 'home',
      label: { en: 'Home', zh: '主页' },
      href: '/',
    },
    {
      id: 'works',
      label: { en: 'Works', zh: '作品' },
      children: [
        {
          id: 'illustrations',
          label: { en: 'Illustrations', zh: '插画' },
          href: '/works/illustrations',
        },
        {
          id: 'external',
          label: { en: 'External', zh: '外部' },
          href: 'https://example.com',
          external: true,
        },
      ],
    },
  ],
}))

vi.mock('../../data/i18n.ts', () => ({
  getLang: vi.fn(() => navigationMocks.currentLang),
  setLang: navigationMocks.setLang,
}))

vi.mock('../../data/navigation.ts', () => ({
  navItems: navigationMocks.navItems,
}))

function getOverlay(): HTMLElement {
  const overlay = document.querySelector<HTMLElement>('#nav-overlay')
  expect(overlay).toBeInstanceOf(HTMLElement)
  return overlay!
}

describe('Navigation React singleton compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    document.body.style.overflow = ''
    navigationMocks.currentLang = 'en'
    navigationMocks.setLang.mockClear()
  })

  it('opens, toggles, and closes through the existing public API', async () => {
    await act(async () => {
      openNavigation()
    })

    expect(document.querySelectorAll('#nav-overlay')).toHaveLength(1)
    expect(getOverlay().classList.contains('nav-overlay--visible')).toBe(true)
    expect(getOverlay().getAttribute('aria-hidden')).toBe('false')
    expect(document.body.style.overflow).toBe('hidden')

    await act(async () => {
      toggleNavigation()
    })

    expect(getOverlay().classList.contains('nav-overlay--visible')).toBe(false)
    expect(getOverlay().classList.contains('nav-overlay--closing')).toBe(true)
    expect(getOverlay().getAttribute('aria-hidden')).toBe('true')
    expect(document.body.style.overflow).toBe('')

    await act(async () => {
      closeNavigation()
    })

    expect(document.querySelectorAll('#nav-overlay')).toHaveLength(1)
  })

  it('closes on Escape', async () => {
    await act(async () => {
      openNavigation()
    })

    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })

    expect(getOverlay().classList.contains('nav-overlay--visible')).toBe(false)
    expect(getOverlay().getAttribute('aria-hidden')).toBe('true')
    expect(document.body.style.overflow).toBe('')
  })

  it('updates labels when language changes and keeps the overlay open', async () => {
    await act(async () => {
      openNavigation()
    })

    const zhButton = document.querySelector<HTMLButtonElement>('#nav-overlay .footer-lang-btn[aria-label="中文"]')
    expect(zhButton).toBeInstanceOf(HTMLButtonElement)

    await act(async () => {
      zhButton!.click()
    })

    expect(navigationMocks.setLang).toHaveBeenCalledWith('zh')
    expect(getOverlay().classList.contains('nav-overlay--visible')).toBe(true)
    expect(getOverlay().textContent).toContain('主页')
    expect(document.querySelector('#nav-overlay .footer-lang-btn.active')?.textContent).toBe('中')
  })

  it('expands and collapses nested menu items', async () => {
    await act(async () => {
      openNavigation()
    })

    const chevron = document.querySelector<HTMLButtonElement>('#nav-overlay .nav-chevron[aria-label="Expand Works"]')
    expect(chevron).toBeInstanceOf(HTMLButtonElement)

    await act(async () => {
      chevron!.click()
    })

    const item = chevron!.closest('.nav-item')
    expect(item?.classList.contains('nav-item--expanded')).toBe(true)
    expect(chevron?.getAttribute('aria-expanded')).toBe('true')
    expect(chevron?.getAttribute('aria-label')).toBe('Collapse Works')

    await act(async () => {
      chevron!.click()
    })

    expect(item?.classList.contains('nav-item--expanded')).toBe(false)
    expect(chevron?.getAttribute('aria-expanded')).toBe('false')
    expect(chevron?.getAttribute('aria-label')).toBe('Expand Works')
  })

  it('remounts when the previous singleton overlay was detached', async () => {
    await act(async () => {
      openNavigation()
    })
    expect(document.querySelectorAll('#nav-overlay')).toHaveLength(1)

    document.body.innerHTML = ''

    await act(async () => {
      openNavigation()
    })

    expect(document.querySelectorAll('#nav-overlay')).toHaveLength(1)
    expect(getOverlay().classList.contains('nav-overlay--visible')).toBe(true)
  })
})

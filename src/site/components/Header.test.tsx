// @vitest-environment jsdom

import { act } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { hideHeader, mountHeader, showHeader } from './Header.ts'

const headerMocks = vi.hoisted(() => ({
  currentLang: 'en' as 'en' | 'zh',
  mountBackToTop: vi.fn(),
  toggleNavigation: vi.fn(),
  getPlatformIcon: vi.fn(() => 'fa-solid fa-link'),
  i18n: {
    en: {
      header: {
        openNav: 'Open Navigation',
        support: 'Support Me',
        supportHref: 'https://patreon.com/MengGe_KKD',
      },
      social: [{ id: 'x', label: 'X', href: 'https://x.com/MengGekkd' }],
    },
    zh: {
      header: {
        openNav: '打开导航',
        support: '给萌哥充电',
        supportHref: 'https://b23.tv/mCPYGcD',
      },
      social: [{ id: 'bilibili', label: '哔哩哔哩', href: 'https://space.bilibili.com/110871903' }],
    },
  },
  navItems: [
    {
      id: 'home',
      label: { en: 'Home', zh: '主页' },
      href: '/',
    },
    {
      id: 'works',
      label: { en: 'Works', zh: '作品' },
      href: '/portfolio',
      children: [
        {
          id: 'illustrations',
          label: { en: 'Illustrations', zh: '插画' },
          href: '/works/illustrations',
        },
      ],
    },
  ],
}))

vi.mock('../../data/i18n.ts', () => ({
  getLang: vi.fn(() => headerMocks.currentLang),
  i18n: headerMocks.i18n,
}))

vi.mock('../../data/navigation.ts', () => ({
  navItems: headerMocks.navItems,
}))

vi.mock('../../utils/platform.ts', () => ({
  getPlatformIcon: headerMocks.getPlatformIcon,
}))

vi.mock('./Navigation.ts', () => ({
  toggleNavigation: headerMocks.toggleNavigation,
}))

vi.mock('./BackToTop.ts', () => ({
  mountBackToTop: headerMocks.mountBackToTop,
}))

describe('Header React singleton compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = '<main id="app"></main>'
    headerMocks.currentLang = 'en'
    headerMocks.mountBackToTop.mockClear()
    headerMocks.toggleNavigation.mockClear()
    headerMocks.getPlatformIcon.mockClear()
  })

  it('mounts once through the existing mountHeader API and mounts BackToTop', async () => {
    await act(async () => {
      mountHeader()
      mountHeader()
    })

    expect(document.querySelectorAll('#site-header')).toHaveLength(1)
    expect(document.body.firstElementChild?.id).toBe('site-header')
    expect(headerMocks.mountBackToTop).toHaveBeenCalledTimes(2)
    expect(document.querySelector('#site-header')?.textContent).toContain('Support Me')
    expect(document.querySelector<HTMLAnchorElement>('.header-support-btn')?.href).toBe('https://patreon.com/MengGe_KKD')
  })

  it('calls toggleNavigation from the mobile nav button', async () => {
    await act(async () => {
      mountHeader()
    })

    document.querySelector<HTMLButtonElement>('#header-nav-toggle')?.click()

    expect(headerMocks.toggleNavigation).toHaveBeenCalledOnce()
  })

  it('updates labels when language changes', async () => {
    await act(async () => {
      mountHeader()
    })

    headerMocks.currentLang = 'zh'
    await act(async () => {
      window.dispatchEvent(new CustomEvent('language-changed', { detail: { lang: 'zh' } }))
    })

    expect(document.querySelector('#site-header')?.textContent).toContain('给萌哥充电')
    expect(document.querySelector('#site-header')?.textContent).toContain('主页')
    expect(document.querySelector<HTMLButtonElement>('#header-nav-toggle')?.getAttribute('aria-label')).toBe('打开导航')
    expect(document.querySelector<HTMLAnchorElement>('.header-social-link')?.getAttribute('aria-label')).toBe('哔哩哔哩')
  })

  it('preserves hideHeader and showHeader behavior', async () => {
    await act(async () => {
      mountHeader()
    })

    hideHeader()
    expect(document.querySelector<HTMLElement>('#site-header')?.style.display).toBe('none')

    showHeader()
    expect(document.querySelector<HTMLElement>('#site-header')?.style.display).toBe('')
  })

  it('remounts when the previous singleton host was detached', async () => {
    await act(async () => {
      mountHeader()
    })
    expect(document.querySelectorAll('#site-header')).toHaveLength(1)

    document.body.innerHTML = '<main id="app"></main>'
    await act(async () => {
      mountHeader()
    })

    expect(document.querySelectorAll('#site-header')).toHaveLength(1)
    expect(document.body.firstElementChild?.id).toBe('site-header')
  })
})

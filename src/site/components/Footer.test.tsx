// @vitest-environment jsdom

import { act } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { hideFooter, mountFooter, showFooter } from './Footer.ts'

const i18nMocks = vi.hoisted(() => ({
  currentLang: 'en' as 'en' | 'zh',
  setLang: vi.fn((lang: 'en' | 'zh') => {
    i18nMocks.currentLang = lang
    window.dispatchEvent(new CustomEvent('language-changed', { detail: { lang } }))
  }),
  i18n: {
    en: {
      footer: {
        copyrightName: '© 2026 MengGe_KKD',
        copyrightHref: '/',
        separator: '|',
        poweredBy: 'Powered by Cloudflare',
        poweredByHref: 'https://www.cloudflare.com',
        openNav: 'Menu',
        easterEgg: 'Hey',
        quickLinks: [{ label: 'Home', href: '/' }],
      },
      social: [{ id: 'x', label: 'X', href: 'https://x.com/MengGekkd' }],
    },
    zh: {
      footer: {
        copyrightName: '© 2026 萌哥坑坑哒',
        copyrightHref: '/',
        separator: '|',
        poweredBy: '部署至 Cloudflare',
        poweredByHref: 'https://www.cloudflare.com/zh-cn/',
        openNav: '菜单',
        easterEgg: '呐',
        quickLinks: [{ label: '主页', href: '/' }],
      },
      social: [{ id: 'bilibili', label: '哔哩哔哩', href: 'https://space.bilibili.com/110871903' }],
    },
  },
}))

vi.mock('../../data/i18n.ts', () => ({
  getLang: vi.fn(() => i18nMocks.currentLang),
  i18n: i18nMocks.i18n,
  setLang: i18nMocks.setLang,
}))

vi.mock('../../utils/platform.ts', () => ({
  getPlatformIcon: vi.fn(() => 'fa-solid fa-link'),
}))

vi.mock('./Navigation.ts', () => ({
  toggleNavigation: vi.fn(),
}))

describe('Footer React singleton compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    i18nMocks.currentLang = 'en'
    i18nMocks.setLang.mockClear()
  })

  it('mounts once through the existing mountFooter API', async () => {
    await act(async () => {
      mountFooter()
      mountFooter()
    })

    expect(document.querySelectorAll('#site-footer')).toHaveLength(1)
    expect(document.querySelector('#site-footer')?.textContent).toContain('Powered by Cloudflare')
  })

  it('updates language through existing footer language buttons', async () => {
    await act(async () => {
      mountFooter()
    })

    const zhButton = document.querySelector<HTMLButtonElement>('.footer-lang-btn[aria-label="中文"]')
    expect(zhButton).toBeInstanceOf(HTMLButtonElement)

    await act(async () => {
      zhButton!.click()
    })

    expect(i18nMocks.setLang).toHaveBeenCalledWith('zh')
    expect(document.querySelector('#site-footer')?.textContent).toContain('部署至 Cloudflare')
  })

  it('preserves hideFooter and showFooter behavior', async () => {
    await act(async () => {
      mountFooter()
    })

    hideFooter()
    expect(document.querySelector<HTMLElement>('#site-footer')?.style.display).toBe('none')

    showFooter()
    expect(document.querySelector<HTMLElement>('#site-footer')?.style.display).toBe('')
  })
})

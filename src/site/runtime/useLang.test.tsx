// @vitest-environment jsdom

import { act, createElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountReactRoot } from '../../shared/react/mountReactRoot.tsx'
import type { Lang } from '../../data/i18n.ts'
import { useLang } from './useLang.ts'

const i18nMocks = vi.hoisted(() => ({
  currentLang: 'en' as Lang,
  getLang: vi.fn(() => i18nMocks.currentLang),
}))

vi.mock('../../data/i18n.ts', () => ({
  getLang: i18nMocks.getLang,
}))

describe('useLang', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    i18nMocks.currentLang = 'en'
    i18nMocks.getLang.mockClear()
    vi.restoreAllMocks()
  })

  it('returns the current language and updates on language-changed events', async () => {
    const container = document.createElement('div')

    await act(async () => {
      mountReactRoot(container, createElement(LangLabel))
    })

    expect(container.textContent).toBe('en')

    await act(async () => {
      i18nMocks.currentLang = 'zh'
      window.dispatchEvent(new CustomEvent('language-changed', { detail: { lang: 'zh' satisfies Lang } }))
    })

    expect(container.textContent).toBe('zh')
  })

  it('cleans up its language-changed listener on unmount', async () => {
    const container = document.createElement('div')
    const removeSpy = vi.spyOn(window, 'removeEventListener')

    let cleanup = () => {}

    await act(async () => {
      cleanup = mountReactRoot(container, createElement(LangLabel))
    })

    await act(async () => {
      cleanup()
    })

    expect(removeSpy).toHaveBeenCalledWith('language-changed', expect.any(Function))
  })
})

function LangLabel() {
  const lang = useLang()

  return createElement('span', null, lang)
}

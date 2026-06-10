// @vitest-environment jsdom

import { describe, expect, it } from 'vitest'
import adminHtml from '../../admin/index.html?raw'

describe('admin HTML entry', () => {
  it('keeps module scripts on the local dev origin for /admin', () => {
    const document = new DOMParser().parseFromString(adminHtml, 'text/html')
    const localAdminUrl = 'http://localhost:5173/admin/'
    const baseHref = document.querySelector('base')?.getAttribute('href')
    const baseUrl = baseHref ? new URL(baseHref, localAdminUrl).href : localAdminUrl
    const scripts = Array.from(document.querySelectorAll<HTMLScriptElement>('script[type="module"][src]'))
    const scriptOrigins = scripts.map(script => new URL(script.getAttribute('src')!, baseUrl).origin)

    expect(scriptOrigins).toContain('http://localhost:5173')
    expect(scriptOrigins).not.toContain('https://menggekkd.me')
  })
})

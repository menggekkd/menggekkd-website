// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HomePage } from './HomePage.tsx'
import type { SectionModelDoc } from '../sectionModels.ts'

vi.mock('../i18n.ts', () => ({
  t: vi.fn((key: string, vars?: Record<string, string>) => {
    const strings: Record<string, string> = {
      'home.title': 'Docs Home',
      'home.subtitle': 'Knowledge base',
      'home.search': 'Search docs',
      'home.sections': 'Sections',
      'home.recent': 'Recent Updates',
      'home.emptyTitle': 'Nothing here',
      'home.emptyDesc': 'No public docs',
      'home.footer': 'Footer HTML',
      'home.docsAcross': 'across',
      'home.docsAcrossSuffix': 'sections',
      'unit.document': 'document',
      'unit.documents': 'documents',
      'unit.doc': 'doc',
      'unit.docs': 'docs',
      'section.docs': 'Docs',
      'section.blog': 'Blog',
      'section.wiki': 'Wiki',
      'desc.docs': 'Docs desc',
      'desc.blog': 'Blog desc',
      'desc.wiki': 'Wiki desc',
    }
    let text = strings[key] || key
    if (vars) {
      for (const [name, value] of Object.entries(vars)) {
        text = text.replace(`{${name}}`, value)
      }
    }
    return text
  }),
  sectionLabel: vi.fn((section: string) => ({ docs: 'Docs', blog: 'Blog', wiki: 'Wiki' }[section] || section)),
  sectionDesc: vi.fn((section: string) => `${section} desc`),
  unitLabel: vi.fn((key: string, count: number) => count === 1 ? key : `${key}s`),
}))

describe('HomePage', () => {
  let host: HTMLElement
  let root: Root
  let originalLocation: Location

  beforeEach(() => {
    ;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    document.body.innerHTML = '<div id="host"></div>'
    host = document.querySelector<HTMLElement>('#host')!
    root = createRoot(host)
    originalLocation = window.location
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { href: '' },
    })
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    })
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('renders the existing docs home structure, section cards, and recent links', async () => {
    await act(async () => {
      root.render(<HomePage publicDocs={createDocs()} sections={['docs', 'blog', 'wiki', 'lab']} />)
    })

    expect(host.querySelector('.doc-portal')).toBeInstanceOf(HTMLElement)
    expect(host.querySelector('.dp-hero-title')?.textContent).toBe('Docs Home')
    expect(host.querySelector('#dp-search')).toBeInstanceOf(HTMLInputElement)
    expect(host.querySelectorAll('.dp-portal-card')).toHaveLength(4)
    expect(host.querySelector('.dp-portal-card--empty')).toBeInstanceOf(HTMLElement)
    expect(host.querySelector<HTMLAnchorElement>('a[href="/docs/docs"]')?.textContent).toContain('Docs')
    expect(host.querySelector('.dp-section-count')?.textContent).toContain('4 documents across 3 sections')
    expect([...host.querySelectorAll<HTMLAnchorElement>('.dp-recent-card')].map(anchor => anchor.getAttribute('href'))).toEqual([
      '/docs/intro',
      '/docs/blog/devlog',
      '/docs/wiki/character',
      '/docs/rendering',
    ])
  })

  it('renders the empty state when there are no public docs', async () => {
    await act(async () => {
      root.render(<HomePage publicDocs={[]} sections={['docs']} />)
    })

    expect(host.querySelector('.dp-empty')?.textContent).toContain('Nothing here')
    expect(host.querySelectorAll('.dp-recent-card')).toHaveLength(0)
  })

  it('navigates to the search page when Enter is pressed with a query', async () => {
    await act(async () => {
      root.render(<HomePage publicDocs={createDocs()} sections={['docs']} />)
    })

    const input = host.querySelector<HTMLInputElement>('#dp-search')!
    input.value = 'render pass'

    await act(async () => {
      input.dispatchEvent(new KeyboardEvent('keydown', {
        bubbles: true,
        key: 'Enter',
      }))
    })

    expect(window.location.href).toBe('/docs/search?q=render%20pass')
  })
})

function createDocs(): SectionModelDoc[] {
  return [
    createDoc('intro', 'docs', 'Intro', '2026-01-04'),
    createDoc('devlog', 'blog', 'Devlog', '2026-01-03'),
    createDoc('character', 'wiki', 'Character', '2026-01-02'),
    createDoc('rendering', 'docs', 'Rendering', '2026-01-01'),
  ]
}

function createDoc(slug: string, section: string, title: string, date: string): SectionModelDoc {
  return {
    slug,
    section,
    updatedAt: `${date}T00:00:00.000Z`,
    meta: {
      title,
      summary: `${title} summary`,
      date,
    },
  }
}

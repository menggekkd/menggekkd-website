// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SearchPage } from './SearchPage.tsx'
import type { SectionModelDoc } from '../sectionModels.ts'

vi.mock('../i18n.ts', () => ({
  t: vi.fn((key: string) => ({
    'nav.home': 'Docs Home',
    'search.all': 'All',
    'search.placeholder': 'Search all',
    'search.resultFor': 'result for',
    'search.resultsFor': 'results for',
    'search.in': 'in',
    'search.noQuery': 'Search the Knowledge Base',
    'search.noQueryDesc': 'Type a query',
    'search.noResults': 'No results found',
    'search.noResultsDesc': 'Try different keywords',
  }[key] || key)),
  sectionLabel: vi.fn((section: string) => ({ docs: 'Docs', blog: 'Blog', wiki: 'Wiki' }[section] || section)),
}))

describe('SearchPage', () => {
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

  it('renders results, counts, active filter chip, and existing result links', async () => {
    await act(async () => {
      root.render(<SearchPage publicDocs={createDocs()} query="render" filterSection="docs" sections={['docs', 'blog', 'wiki']} />)
    })

    expect(host.querySelector('.doc-portal')).toBeInstanceOf(HTMLElement)
    expect(host.querySelector<HTMLInputElement>('#dp-search-input-lg')?.value).toBe('render')
    expect(host.querySelector('#dp-search-clear')).toBeInstanceOf(HTMLButtonElement)
    expect(host.querySelector('.dp-search-stats')?.textContent).toContain('1 result for "render" in Docs')
    expect([...host.querySelectorAll('.dp-filter-chip')].map(chip => chip.textContent)).toEqual([
      'All2',
      ' Docs1',
      ' Blog1',
      ' Wiki0',
    ])
    expect(host.querySelector('.dp-filter-chip.is-active')?.getAttribute('data-section')).toBe('docs')
    expect(host.querySelector<HTMLAnchorElement>('.dp-search-result-card')?.getAttribute('href')).toBe('/docs/render-pipeline')
    expect(host.querySelector('.dp-sr-path')?.textContent).toBe('/docs/render-pipeline')
  })

  it('renders no-query and no-results states', async () => {
    await act(async () => {
      root.render(<SearchPage publicDocs={createDocs()} query="" filterSection="" sections={['docs']} />)
    })
    expect(host.querySelector('.dp-empty')?.textContent).toContain('Search the Knowledge Base')

    await act(async () => {
      root.render(<SearchPage publicDocs={createDocs()} query="missing" filterSection="" sections={['docs']} />)
    })
    expect(host.querySelector('.dp-empty')?.textContent).toContain('No results found')
  })

  it('updates location for filter chips, Enter search, and clear button', async () => {
    await act(async () => {
      root.render(<SearchPage publicDocs={createDocs()} query="render" filterSection="docs" sections={['docs', 'blog']} />)
    })

    const searchInput = host.querySelector<HTMLInputElement>('#dp-search-input-lg')!
    searchInput.value = 'weekly notes'
    await act(async () => {
      host.querySelectorAll<HTMLButtonElement>('.dp-filter-chip')[2].click()
    })
    expect(window.location.href).toBe('/docs/search?q=weekly+notes&section=blog')

    searchInput.value = 'render pass'
    await act(async () => {
      searchInput.dispatchEvent(new KeyboardEvent('keydown', {
        bubbles: true,
        key: 'Enter',
      }))
    })
    expect(window.location.href).toBe('/docs/search?q=render+pass&section=docs')

    await act(async () => {
      host.querySelector<HTMLButtonElement>('#dp-search-clear')?.click()
    })
    expect(window.location.href).toBe('/docs/search?section=docs')
  })
})

function createDocs(): SectionModelDoc[] {
  return [
    {
      slug: 'render-pipeline',
      section: 'docs',
      updatedAt: '2026-01-01T00:00:00.000Z',
      meta: {
        title: { en: 'Render Pipeline', zh: '渲染流程' },
        summary: 'Lighting pass',
        date: '2026-01-01',
        badges: ['Guide'],
      },
    },
    {
      slug: 'weekly-notes',
      section: 'blog',
      updatedAt: '2026-01-02T00:00:00.000Z',
      meta: {
        title: 'Weekly Notes',
        summary: 'Render planning',
      },
    },
  ]
}

// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SectionPage } from './SectionPage.tsx'
import type { SectionModelDoc, SectionModelFolder } from '../sectionModels.ts'

vi.mock('../i18n.ts', () => ({
  t: vi.fn((key: string, vars?: Record<string, string>) => {
    const strings: Record<string, string> = {
      'nav.home': 'Docs Home',
      'folder.title': 'Folders',
      'folder.allDocs': 'All Documents',
      'folder.allPosts': 'All Posts',
      'folder.uncategorized': 'Uncategorized',
      'list.emptyTitle': 'Nothing here',
      'list.emptyDesc': 'No docs in {section}',
      'list.search': 'Search in {section}',
      'blog.subtitle': 'Blog subtitle',
      'wiki.subtitle': 'Wiki subtitle',
      'lab.subtitle': 'Lab subtitle',
      'lab.status.done': 'Complete',
      'lab.status.wip': 'WIP',
      'projects.subtitle': 'Projects subtitle',
      'unit.document': 'document',
      'unit.documents': 'documents',
      'unit.post': 'post',
      'unit.posts': 'posts',
      'unit.entry': 'entry',
      'unit.entries': 'entries',
      'unit.project': 'project',
      'unit.projects': 'projects',
    }
    let text = strings[key] || key
    if (vars) {
      for (const [name, value] of Object.entries(vars)) {
        text = text.replace(`{${name}}`, value)
      }
    }
    return text
  }),
  sectionLabel: vi.fn((section: string) => ({ docs: 'Docs', blog: 'Blog', wiki: 'Wiki', lab: 'Lab', projects: 'Projects' }[section] || section)),
  sectionDesc: vi.fn((section: string) => `${section} desc`),
  unitLabel: vi.fn((key: string, count: number) => count === 1 ? key : `${key}s`),
}))

describe('SectionPage', () => {
  let host: HTMLElement
  let root: Root
  let originalLocation: Location
  let scrollIntoView: ReturnType<typeof vi.fn>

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
    scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView as unknown as Element['scrollIntoView']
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

  it('renders docs sidebar tree, document cards, and section search navigation', async () => {
    await act(async () => {
      root.render(<SectionPage section="docs" docs={createDocs()} folders={createFolders()} />)
    })

    expect(host.querySelector('.doc-portal')).toBeInstanceOf(HTMLElement)
    expect(host.querySelector('.dp-docs-layout')).toBeInstanceOf(HTMLElement)
    expect(host.querySelectorAll('.dp-sidebar-folder')).toHaveLength(4)
    expect(host.querySelector('[data-folder-id="root-a"]')?.textContent).toContain('Folder A')
    expect(host.querySelector('[data-folder-id="__uncat__"]')?.textContent).toContain('Uncategorized')
    expect(host.querySelector<HTMLAnchorElement>('.dp-doc-card')?.getAttribute('href')).toBe('/docs/root-doc')
    expect(host.querySelector('.dp-doc-card')?.getAttribute('data-folder-ids')).toBe('root-a')

    const input = host.querySelector<HTMLInputElement>('.dp-section-search-input')!
    input.value = 'render pass'
    await act(async () => {
      input.dispatchEvent(new KeyboardEvent('keydown', {
        bubbles: true,
        key: 'Enter',
      }))
    })
    expect(window.location.href).toBe('/docs/search?q=render%20pass&section=docs')
  })

  it('renders the blog timeline and cleans up scroll behavior through React', async () => {
    await act(async () => {
      root.render(<SectionPage section="blog" docs={[
        createDoc('new-post', 'blog', '2026-06-10', { folders: ['root-a'] }),
        createDoc('old-post', 'blog', '2025-01-01', { folders: ['root-a'] }),
      ]} folders={createFolders()} />)
    })

    expect(host.querySelector('.dp-blog-layout')).toBeInstanceOf(HTMLElement)
    expect([...host.querySelectorAll('.dp-timeline-item')].map(item => item.getAttribute('data-year'))).toEqual(['2026', '2025'])
    await act(async () => {
      host.querySelector<HTMLElement>('.dp-timeline-item')?.click()
    })
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })

    const sections = host.querySelectorAll<HTMLElement>('.dp-blog-year')
    sections[0].getBoundingClientRect = () => ({ top: 100 } as DOMRect)
    sections[1].getBoundingClientRect = () => ({ top: 1000 } as DOMRect)
    await act(async () => {
      window.dispatchEvent(new Event('scroll'))
    })
    expect(host.querySelector('.dp-timeline-item.is-active')?.getAttribute('data-year')).toBe('2026')
  })

  it('renders wiki, lab, projects, and empty section variants with existing classes', async () => {
    await act(async () => {
      root.render(<SectionPage section="wiki" docs={[
        createDoc('wiki-root', 'wiki', '2026-01-01', { folders: ['root-a'] }),
        createDoc('wiki-child', 'wiki', '2026-01-02', { folders: ['child-a'] }),
      ]} folders={createFolders()} />)
    })
    expect(host.querySelector('.dp-wiki-category')?.textContent).toContain('Folder A')
    expect(host.querySelector('.dp-wiki-category')?.textContent).toContain('wiki-root')
    expect([...host.querySelectorAll('.dp-wiki-category')].at(1)?.textContent).toContain('Other')

    await act(async () => {
      root.render(<SectionPage section="lab" docs={[createDoc('lab-done', 'lab', '2026-01-01', { badges: ['Complete'] })]} folders={[]} />)
    })
    expect(host.querySelector('.dp-lab-card-status--done')?.textContent).toBe('Complete')

    await act(async () => {
      root.render(<SectionPage section="projects" docs={[
        createDoc('old-project', 'projects', '2024-01-01'),
        createDoc('new-project', 'projects', '2026-01-01'),
      ]} folders={[]} />)
    })
    expect([...host.querySelectorAll<HTMLAnchorElement>('.dp-project-card')].map(card => card.getAttribute('href'))).toEqual([
      '/docs/projects/new-project',
      '/docs/projects/old-project',
    ])

    await act(async () => {
      root.render(<SectionPage section="docs" docs={[]} folders={[]} />)
    })
    expect(host.querySelector('.dp-empty')?.textContent).toContain('Nothing here')
  })
})

function createFolders(): SectionModelFolder[] {
  return [
    { id: 'root-a', name: 'Folder A' },
    { id: 'child-a', name: 'Child A', parentId: 'root-a' },
    { id: 'root-b', name: 'Folder B' },
  ]
}

function createDocs(): SectionModelDoc[] {
  return [
    createDoc('root-doc', 'docs', '2026-01-01', { folders: ['root-a'] }),
    createDoc('child-doc', 'docs', '2026-01-02', { folders: ['child-a'] }),
    createDoc('uncat-doc', 'docs', '2026-01-03'),
  ]
}

function createDoc(
  slug: string,
  section: string,
  date: string,
  overrides: Partial<SectionModelDoc> & { badges?: string[] } = {},
): SectionModelDoc {
  const { badges, ...docOverrides } = overrides
  return {
    slug,
    section,
    updatedAt: `${date}T00:00:00.000Z`,
    meta: {
      title: slug,
      summary: `${slug} summary`,
      date,
      ...(badges ? { badges } : {}),
    },
    ...docOverrides,
  }
}

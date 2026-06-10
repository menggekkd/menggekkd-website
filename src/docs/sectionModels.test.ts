import { describe, expect, it } from 'vitest'
import {
  buildHomeSectionSummaries,
  getRecentDocHref,
  groupBlogDocsByYear,
  groupDocsByRootFolder,
  groupWikiDocsByCategory,
  inferLabStatus,
  sortDocsByDateDesc,
  type SectionModelDoc,
  type SectionModelFolder,
} from './sectionModels.ts'

describe('groupDocsByRootFolder', () => {
  it('assigns documents to root folders and keeps unassigned documents uncategorized', () => {
    const folders = createFolders()
    const docs = createDocs()

    const model = groupDocsByRootFolder(docs, folders)

    expect(model.rootFolders.map(folder => folder.id)).toEqual(['root-a', 'root-b'])
    expect(model.byFolder.get('root-a')?.map(doc => doc.slug)).toEqual(['root-doc', 'child-doc'])
    expect(model.byFolder.get('root-b')?.map(doc => doc.slug)).toEqual([])
    expect(model.uncategorized.map(doc => doc.slug)).toEqual(['uncat-doc', 'missing-folder-doc'])
  })
})

describe('groupBlogDocsByYear', () => {
  it('sorts posts by date descending and groups them by year', () => {
    const model = groupBlogDocsByYear([
      createDoc('old-post', 'blog', '2024-02-01'),
      createDoc('new-post', 'blog', '2026-06-10'),
      createDoc('fallback-date-post', 'blog', undefined, { updatedAt: '2025-01-01T00:00:00.000Z' }),
    ])

    expect(model.sorted.map(doc => doc.slug)).toEqual(['new-post', 'fallback-date-post', 'old-post'])
    expect(model.years).toEqual(['2026', '2025', '2024'])
    expect(model.byYear.get('2025')?.map(doc => doc.slug)).toEqual(['fallback-date-post'])
  })
})

describe('groupWikiDocsByCategory', () => {
  it('groups direct root-folder documents by folder name and child-only documents under Other', () => {
    const model = groupWikiDocsByCategory([
      createDoc('root-doc', 'wiki', '2026-01-01', { folders: ['root-a'] }),
      createDoc('child-only-doc', 'wiki', '2026-01-02', { folders: ['child-a'] }),
      createDoc('uncat-doc', 'wiki', '2026-01-03'),
    ], createFolders())

    expect(model.byCategory.get('Folder A')?.map(doc => doc.slug)).toEqual(['root-doc'])
    expect(model.byCategory.get('Other')?.map(doc => doc.slug)).toEqual(['child-only-doc'])
    expect(model.uncategorized.map(doc => doc.slug)).toEqual(['uncat-doc'])
  })
})

describe('inferLabStatus', () => {
  it('infers done and wip statuses from badges or explicit meta status', () => {
    expect(inferLabStatus(createDoc('done-badge', 'lab', '2026-01-01', { badges: ['Complete'] }))).toEqual({
      key: 'done',
      className: 'dp-lab-card-status--done',
    })
    expect(inferLabStatus(createDoc('wip-status', 'lab', '2026-01-01', { status: 'wip' }))).toEqual({
      key: 'wip',
      className: 'dp-lab-card-status--wip',
    })
    expect(inferLabStatus(createDoc('no-status', 'lab', '2026-01-01'))).toEqual({
      key: '',
      className: '',
    })
  })
})

describe('sortDocsByDateDesc', () => {
  it('sorts projects by meta date and falls back to updatedAt', () => {
    const sorted = sortDocsByDateDesc([
      createDoc('old-project', 'projects', '2024-01-01'),
      createDoc('updated-project', 'projects', undefined, { updatedAt: '2025-01-01T00:00:00.000Z' }),
      createDoc('new-project', 'projects', '2026-01-01'),
    ])

    expect(sorted.map(doc => doc.slug)).toEqual(['new-project', 'updated-project', 'old-project'])
  })
})

describe('home section models', () => {
  it('builds section summaries and preserves recent docs href compatibility', () => {
    const docs = [
      createDoc('doc-one', 'docs', '2026-01-01'),
      createDoc('doc-two', 'docs', '2026-01-02'),
      createDoc('blog-one', 'blog', '2026-01-03'),
      createDoc('wiki-one', 'wiki', '2026-01-04'),
    ]

    expect(buildHomeSectionSummaries(docs, ['docs', 'blog']).map(section => ({
      id: section.id,
      count: section.count,
      slugs: section.docs.map(doc => doc.slug),
    }))).toEqual([
      { id: 'docs', count: 2, slugs: ['doc-one', 'doc-two'] },
      { id: 'blog', count: 1, slugs: ['blog-one'] },
    ])
    expect(getRecentDocHref(docs[0])).toBe('/docs/doc-one')
    expect(getRecentDocHref(docs[2])).toBe('/docs/blog/blog-one')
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
    createDoc('missing-folder-doc', 'docs', '2026-01-04', { folders: ['missing-folder'] }),
  ]
}

function createDoc(
  slug: string,
  section: string,
  date: string | undefined,
  overrides: Partial<SectionModelDoc> & { badges?: string[]; status?: string } = {},
): SectionModelDoc {
  const { badges, status, ...docOverrides } = overrides
  return {
    slug,
    section,
    updatedAt: '2024-01-01T00:00:00.000Z',
    meta: {
      title: slug,
      summary: '',
      ...(date ? { date } : {}),
      ...(badges ? { badges } : {}),
      ...(status ? { status } : {}),
    },
    ...docOverrides,
  }
}

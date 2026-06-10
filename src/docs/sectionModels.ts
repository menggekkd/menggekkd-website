type LocalizedText = string | { en?: string; zh?: string }

import { buildDocsDocumentHref } from './routing.ts'

export interface SectionModelDoc {
  slug: string
  section: string
  updatedAt: string
  folders?: string[]
  meta: {
    title?: LocalizedText
    summary?: LocalizedText
    date?: string
    badges?: LocalizedText[]
    status?: string
  }
}

export interface SectionModelFolder {
  id: string
  name: string
  parentId?: string | null
}

export interface RootFolderModel<TDoc extends SectionModelDoc, TFolder extends SectionModelFolder = SectionModelFolder> {
  rootFolders: TFolder[]
  byFolder: Map<string, TDoc[]>
  uncategorized: TDoc[]
}

export interface BlogYearModel<TDoc extends SectionModelDoc> {
  sorted: TDoc[]
  byYear: Map<string, TDoc[]>
  years: string[]
}

export interface WikiCategoryModel<TDoc extends SectionModelDoc> {
  byCategory: Map<string, TDoc[]>
  uncategorized: TDoc[]
}

export interface LabStatusModel {
  key: '' | 'done' | 'wip'
  className: string
}

export interface HomeSectionSummary<TDoc extends SectionModelDoc> {
  id: string
  count: number
  docs: TDoc[]
}

function getDocDate(doc: SectionModelDoc): string {
  return doc.meta.date || doc.updatedAt
}

export function sortDocsByDateDesc<TDoc extends SectionModelDoc>(docs: TDoc[]): TDoc[] {
  return [...docs].sort((a, b) => getDocDate(b).localeCompare(getDocDate(a)))
}

export function groupDocsByRootFolder<TDoc extends SectionModelDoc, TFolder extends SectionModelFolder>(
  docs: TDoc[],
  folders: TFolder[],
): RootFolderModel<TDoc, TFolder> {
  const folderMap = new Map<string, TFolder>()
  for (const folder of folders) folderMap.set(folder.id, folder)

  const rootFolders = folders.filter(folder => !folder.parentId)
  const uncategorized: TDoc[] = []
  const byFolder = new Map<string, TDoc[]>()
  for (const folder of rootFolders) byFolder.set(folder.id, [])

  for (const doc of docs) {
    if (!doc.folders || doc.folders.length === 0) {
      uncategorized.push(doc)
      continue
    }

    let assigned = false
    for (const folderId of doc.folders) {
      const folder = folderMap.get(folderId)
      if (!folder) continue
      const rootId = folder.parentId || folder.id
      if (byFolder.has(rootId)) {
        byFolder.get(rootId)!.push(doc)
        assigned = true
        break
      }
    }
    if (!assigned) uncategorized.push(doc)
  }

  return { rootFolders, byFolder, uncategorized }
}

export function groupBlogDocsByYear<TDoc extends SectionModelDoc>(docs: TDoc[]): BlogYearModel<TDoc> {
  const sorted = sortDocsByDateDesc(docs)
  const byYear = new Map<string, TDoc[]>()
  const years: string[] = []

  for (const doc of sorted) {
    const year = getDocDate(doc).slice(0, 4)
    if (!byYear.has(year)) {
      byYear.set(year, [])
      years.push(year)
    }
    byYear.get(year)!.push(doc)
  }

  return { sorted, byYear, years }
}

export function groupWikiDocsByCategory<TDoc extends SectionModelDoc>(
  docs: TDoc[],
  folders: SectionModelFolder[],
): WikiCategoryModel<TDoc> {
  const byCategory = new Map<string, TDoc[]>()
  const uncategorized: TDoc[] = []

  for (const doc of docs) {
    if (!doc.folders || doc.folders.length === 0) {
      uncategorized.push(doc)
      continue
    }

    const root = doc.folders
      .map(folderId => folders.find(folder => folder.id === folderId))
      .find(folder => folder && !folder.parentId)
    const key = root?.name || 'Other'
    if (!byCategory.has(key)) byCategory.set(key, [])
    byCategory.get(key)!.push(doc)
  }

  return { byCategory, uncategorized }
}

export function inferLabStatus(doc: SectionModelDoc | undefined): LabStatusModel {
  const badges = doc?.meta.badges || []
  const lower = badges.filter(badge => typeof badge === 'string').map(badge => badge.toLowerCase())
  if (lower.some(badge => badge.includes('done') || badge.includes('complete') || badge.includes('completed'))) {
    return { key: 'done', className: 'dp-lab-card-status--done' }
  }
  if (lower.some(badge => badge.includes('wip') || badge.includes('progress') || badge.includes('active'))) {
    return { key: 'wip', className: 'dp-lab-card-status--wip' }
  }

  if (doc?.meta.status === 'done') return { key: 'done', className: 'dp-lab-card-status--done' }
  if (doc?.meta.status === 'wip') return { key: 'wip', className: 'dp-lab-card-status--wip' }
  return { key: '', className: '' }
}

export function buildHomeSectionSummaries<TDoc extends SectionModelDoc>(
  docs: TDoc[],
  sections: readonly string[],
): HomeSectionSummary<TDoc>[] {
  return sections.map(section => {
    const sectionDocs = docs.filter(doc => doc.section === section)
    return {
      id: section,
      count: sectionDocs.length,
      docs: sectionDocs.slice(0, 3),
    }
  })
}

export function getRecentDocHref(doc: SectionModelDoc): string {
  return buildDocsDocumentHref(doc.section, doc.slug)
}

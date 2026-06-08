import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import {
  deleteAdminDocument,
  deleteDocFolder,
  fetchDocFolders,
  getAdminDocuments,
  renameDocFolder,
  saveAdminDocument,
  saveDocFolders,
  type AdminDocument,
  type DocFolder,
} from '../data/bridge.ts'
import type { IDocumentMeta } from '../../data/document.ts'
import { markdownToHtml } from '../../utils/markdown.ts'
import { showToast } from '../components/Toast.ts'

const SECTIONS = ['docs', 'blog', 'wiki', 'lab', 'projects'] as const
type Section = typeof SECTIONS[number]

function sectionIcon(section: string): string {
  const icons: Record<string, string> = {
    docs: 'fa-solid fa-file-lines',
    blog: 'fa-solid fa-pen-to-square',
    wiki: 'fa-solid fa-book',
    lab: 'fa-solid fa-flask',
    projects: 'fa-solid fa-cubes',
  }
  return icons[section] || 'fa-solid fa-file-lines'
}

function sectionLabel(section: string): string {
  const labels: Record<string, string> = {
    docs: 'Docs',
    blog: 'Blog',
    wiki: 'Wiki',
    lab: 'Lab',
    projects: 'Projects',
  }
  return labels[section] || section
}

function visibilityBadge(visibility: AdminDocument['visibility']): ReactElement {
  if (visibility === 'public') return <span style={{ color: 'var(--a-success)', fontSize: '0.75rem' }}><i className="fa-solid fa-globe" /> Public</span>
  if (visibility === 'unlisted') return <span style={{ color: 'var(--a-warning)', fontSize: '0.75rem' }}><i className="fa-solid fa-link" /> Unlisted</span>
  return <span style={{ color: 'var(--a-danger)', fontSize: '0.75rem' }}><i className="fa-solid fa-lock" /> Private</span>
}

function titleText(document: AdminDocument): string {
  return typeof document.meta.title === 'string' ? document.meta.title : document.meta.title?.en || document.slug
}

function makeDefaultDateDisplay(): { en: string; zh: string } {
  return {
    en: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
    zh: new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }),
  }
}

export async function fetchDocumentFolders(section: Section): Promise<DocFolder[]> {
  return fetchDocFolders(section)
}

interface DocumentManagerIslandProps {
  initialFolders: DocFolder[]
}

export function DocumentManagerIsland({ initialFolders }: DocumentManagerIslandProps): ReactElement {
  const [version, setVersion] = useState(0)
  const [currentSection, setCurrentSection] = useState<Section>('docs')
  const [folders, setFolders] = useState(initialFolders)
  const [currentFolderId, setCurrentFolderId] = useState('')
  const [folderSearchQuery, setFolderSearchQuery] = useState('')
  const [docSearchQuery, setDocSearchQuery] = useState('')
  const [editorSlug, setEditorSlug] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [selectedSlugs, setSelectedSlugs] = useState<Set<string>>(() => new Set())
  const documents = useMemo(() => getAdminDocuments(), [version])

  function refresh(): void {
    setVersion(value => value + 1)
  }

  async function switchSection(section: Section): Promise<void> {
    setCurrentSection(section)
    setCurrentFolderId('')
    setDocSearchQuery('')
    setSelectedSlugs(new Set())
    setFolders(await fetchDocFolders(section))
  }

  async function createFolder(parentId: string | null): Promise<void> {
    const name = window.prompt('Folder name:')
    if (!name) return
    const id = crypto.randomUUID()
    const nextFolders = [...folders, { id, section: currentSection, name, parentId, createdAt: new Date().toISOString() }]
    await saveDocFolders(currentSection, nextFolders)
    setFolders(nextFolders)
    showToast(`Folder "${name}" created`, 'success')
  }

  async function clearFolders(): Promise<void> {
    if (!window.confirm(`Delete ALL folders in ${sectionLabel(currentSection)}? This cannot be undone.`)) return
    await saveDocFolders(currentSection, [])
    setFolders([])
    showToast('All folders cleared', 'success')
  }

  async function renameFolder(folderId: string): Promise<void> {
    const folder = folders.find(item => item.id === folderId)
    const name = window.prompt('New name:', folder?.name)
    if (!name || name === folder?.name) return
    await renameDocFolder(folderId, name)
    setFolders(await fetchDocFolders(currentSection))
    showToast('Renamed', 'success')
  }

  async function removeFolder(folderId: string): Promise<void> {
    if (!window.confirm('Delete this folder and its sub-folders?')) return
    await deleteDocFolder(folderId)
    setFolders(await fetchDocFolders(currentSection))
    showToast('Folder deleted', 'success')
  }

  function openEditor(slug?: string): void {
    setEditorSlug(slug ?? null)
    setIsCreating(!slug)
  }

  function closeEditor(): void {
    setEditorSlug(null)
    setIsCreating(false)
  }

  async function deleteDocument(slug: string): Promise<void> {
    if (!window.confirm(`Delete "${slug}"?`)) return
    await deleteAdminDocument(slug)
    showToast('Deleted', 'success')
    refresh()
  }

  async function viewDocument(slug: string): Promise<void> {
    const document = getAdminDocuments().find(item => item.slug === slug)
    const section = document?.section || 'docs'
    window.open(`https://docs.menggekkd.me/${section}/${slug}`, '_blank')
  }

  function toggleSelected(slug: string): void {
    setSelectedSlugs(value => {
      const next = new Set(value)
      if (next.has(slug)) next.delete(slug)
      else next.add(slug)
      return next
    })
  }

  function toggleAll(slugs: string[]): void {
    setSelectedSlugs(value => {
      const allSelected = slugs.length > 0 && slugs.every(slug => value.has(slug))
      return allSelected ? new Set() : new Set(slugs)
    })
  }

  async function batchMoveToFolder(): Promise<void> {
    const folderId = window.prompt('Folder ID (copy from folder tree):')
    if (!folderId || selectedSlugs.size === 0) return
    const docs = getAdminDocuments()
    for (const slug of selectedSlugs) {
      const document = docs.find(item => item.slug === slug)
      if (document && !document.folders.includes(folderId)) {
        document.folders = [...document.folders, folderId]
        await saveAdminDocument(document)
      }
    }
    setSelectedSlugs(new Set())
    showToast('Documents moved', 'success')
    refresh()
  }

  async function batchDelete(): Promise<void> {
    if (!window.confirm(`Delete ${selectedSlugs.size} document(s)?`)) return
    for (const slug of selectedSlugs) await deleteAdminDocument(slug)
    setSelectedSlugs(new Set())
    showToast('Deleted', 'success')
    refresh()
  }

  const filteredFolders = useMemo(() => {
    const query = folderSearchQuery.toLowerCase()
    return folders.filter(folder => !query || folder.name.toLowerCase().includes(query))
  }, [folderSearchQuery, folders])
  const sectionDocs = documents.filter(document => document.section === currentSection)
  const folderFiltered = currentFolderId ? sectionDocs.filter(document => document.folders?.includes(currentFolderId)) : sectionDocs
  const query = docSearchQuery.toLowerCase()
  const filteredDocs = query
    ? folderFiltered.filter(document => titleText(document).toLowerCase().includes(query) || document.slug.toLowerCase().includes(query))
    : folderFiltered
  const selectedCount = selectedSlugs.size
  const allFilteredSelected = filteredDocs.length > 0 && filteredDocs.every(document => selectedSlugs.has(document.slug))
  const activeEditorDocument = editorSlug ? getAdminDocuments().find(document => document.slug === editorSlug) ?? null : null
  const editorOpen = isCreating || !!activeEditorDocument

  return (
    <div data-react-island="document-manager">
      <div className="admin-im-layout">
        <aside className="admin-im-sidebar" id="dm-sidebar">
          <div className="admin-im-sidebar-header"><h4><i className="fa-solid fa-layer-group" /> Sections</h4></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 12 }} id="dm-section-list">
            {SECTIONS.map(section => (
              <button
                className={`admin-im-folder-item${section === currentSection ? ' active' : ''}`}
                data-section={section}
                key={section}
                type="button"
                style={{ justifyContent: 'flex-start', gap: 8, padding: '6px 10px' }}
                onClick={() => void switchSection(section)}
              >
                <span><i className={sectionIcon(section)} /></span><span>{sectionLabel(section)}</span>
              </button>
            ))}
          </div>
          <div className="admin-im-sidebar-header">
            <h4><i className="fa-solid fa-folder-tree" /> Folders</h4>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="admin-btn-icon" id="dm-folder-add" title="New Folder" type="button" onClick={() => void createFolder(currentFolderId || null)}>
                <i className="fa-solid fa-plus" />
              </button>
              <button className="admin-btn-icon" id="dm-folder-clear" title="Clear All Folders" type="button" style={{ color: 'var(--a-danger)' }} onClick={() => void clearFolders()}>
                <i className="fa-solid fa-trash-can" />
              </button>
            </div>
          </div>
          <div className="admin-im-sidebar-search">
            <i className="fa-solid fa-magnifying-glass" />
            <input className="admin-search-input" id="dm-folder-search" type="text" placeholder="Filter folders..." value={folderSearchQuery} onInput={event => setFolderSearchQuery(event.currentTarget.value)} />
          </div>
          <ul className="admin-im-folder-tree" id="dm-folder-tree">
            <li className={`admin-im-folder-item${!currentFolderId ? ' active' : ''}`} data-folder-id="" style={{ paddingLeft: 12, cursor: 'pointer' }} onClick={() => setCurrentFolderId('')}>
              <span style={{ width: 14, flexShrink: 0 }} />
              <i className="fa-solid fa-layer-group" style={{ fontSize: '0.85rem', color: 'var(--a-accent)', flexShrink: 0 }} />
              <span style={{ flex: 1, fontWeight: 600 }}>All Documents</span>
            </li>
            {filteredFolders.length === 0 ? (
              <li style={{ padding: 8, color: 'var(--a-text-3)', fontSize: '0.78rem' }}>No folders</li>
            ) : filteredFolders.map(folder => (
              <FolderRow
                key={folder.id}
                folder={folder}
                active={folder.id === currentFolderId}
                onSelect={() => setCurrentFolderId(folder.id)}
                onRename={() => void renameFolder(folder.id)}
                onSubfolder={() => void createFolder(folder.id)}
                onDelete={() => void removeFolder(folder.id)}
              />
            ))}
          </ul>
        </aside>
        <main className="admin-im-main">
          <div className="admin-card" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div className="admin-card-header">
              <h3 style={{ flexShrink: 0 }}><i className="fa-solid fa-file-lines" /> <i className={sectionIcon(currentSection)} /> {sectionLabel(currentSection)}</h3>
              <div className="admin-toolbar" style={{ flex: 1, justifyContent: 'flex-end', gap: 12 }}>
                <div className="admin-search-wrap">
                  <i className="fa-solid fa-magnifying-glass" />
                  <input className="admin-search-input" id="dm-search" type="text" placeholder="Search documents..." value={docSearchQuery} onInput={event => setDocSearchQuery(event.currentTarget.value)} />
                  {docSearchQuery ? <button className="admin-search-clear" id="dm-search-clear" type="button" onClick={() => setDocSearchQuery('')}><i className="fa-solid fa-xmark" /></button> : null}
                </div>
                <span id="dm-count" style={{ fontSize: '0.82rem', color: 'var(--a-text-2)' }}>{filteredDocs.length} document{filteredDocs.length !== 1 ? 's' : ''}</span>
                <button className="admin-btn admin-btn-primary admin-btn-sm" id="dm-new-btn" type="button" onClick={() => openEditor()}>
                  <i className="fa-solid fa-file-circle-plus" /> Create
                </button>
              </div>
            </div>
            <div className="admin-im-batch" id="dm-batch" style={{ display: selectedCount > 0 ? 'flex' : 'none' }}>
              <span id="dm-batch-count">{selectedCount} selected</span>
              <button className="admin-btn admin-btn-sm" id="dm-batch-folder" type="button" onClick={() => void batchMoveToFolder()}><i className="fa-solid fa-folder-plus" /> Add to Folder</button>
              <button className="admin-btn admin-btn-sm admin-btn-danger" id="dm-batch-del" type="button" onClick={() => void batchDelete()}><i className="fa-solid fa-trash" /> Delete</button>
            </div>
            <div id="dm-list-container" style={{ flex: 1, minHeight: 0 }}>
              <DocumentList
                currentSection={currentSection}
                docs={filteredDocs}
                folders={folders}
                selectedSlugs={selectedSlugs}
                allSelected={allFilteredSelected}
                onSelect={toggleSelected}
                onSelectAll={() => toggleAll(filteredDocs.map(document => document.slug))}
                onEdit={openEditor}
                onView={slug => void viewDocument(slug)}
                onDelete={slug => void deleteDocument(slug)}
              />
            </div>
          </div>
        </main>
      </div>
      <div id="doc-editor-container">
        {editorOpen ? (
          <DocumentEditorModal
            key={activeEditorDocument?.slug ?? 'new'}
            existing={activeEditorDocument}
            currentSection={currentSection}
            folders={folders}
            onClose={closeEditor}
            onSaved={() => {
              closeEditor()
              refresh()
            }}
          />
        ) : null}
      </div>
    </div>
  )
}

interface FolderRowProps {
  folder: DocFolder
  active: boolean
  onSelect: () => void
  onRename: () => void
  onSubfolder: () => void
  onDelete: () => void
}

function FolderRow({ folder, active, onSelect, onRename, onSubfolder, onDelete }: FolderRowProps): ReactElement {
  return (
    <li className={`admin-im-folder-item${active ? ' active' : ''}`} data-folder-id={folder.id} style={{ paddingLeft: 12, cursor: 'pointer' }} onClick={onSelect}>
      <span style={{ width: 14, flexShrink: 0 }} />
      <i className={`fa-solid fa-folder${active ? '-open' : ''}`} style={{ fontSize: '0.85rem', color: 'var(--a-accent)', flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{folder.name}</span>
      <button className="admin-btn-icon" type="button" title="Rename" onClick={event => { event.stopPropagation(); onRename() }}><i className="fa-solid fa-pen" /></button>
      <button className="admin-btn-icon" type="button" title="New Sub-folder" onClick={event => { event.stopPropagation(); onSubfolder() }}><i className="fa-solid fa-folder-plus" /></button>
      <button className="admin-btn-icon" type="button" title="Delete" style={{ color: 'var(--a-danger)' }} onClick={event => { event.stopPropagation(); onDelete() }}><i className="fa-solid fa-trash" /></button>
    </li>
  )
}

interface DocumentListProps {
  currentSection: Section
  docs: AdminDocument[]
  folders: DocFolder[]
  selectedSlugs: Set<string>
  allSelected: boolean
  onSelect: (slug: string) => void
  onSelectAll: () => void
  onEdit: (slug: string) => void
  onView: (slug: string) => void
  onDelete: (slug: string) => void
}

function DocumentList({ currentSection, docs, folders, selectedSlugs, allSelected, onSelect, onSelectAll, onEdit, onView, onDelete }: DocumentListProps): ReactElement {
  if (docs.length === 0) {
    return (
      <div className="admin-empty-state">
        <i className="fa-solid fa-file-circle-plus" />
        <h3>No documents</h3>
        <p>Create your first document in {sectionLabel(currentSection)}.</p>
      </div>
    )
  }

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th style={{ width: 40 }}>
              <div className={`admin-table-check dm-sel-all${allSelected ? ' checked' : ''}`} id="dm-sel-all" onClick={onSelectAll}><i className="fa-solid fa-circle-check" /></div>
            </th>
            <th>Slug</th>
            <th>Title</th>
            <th>Folders</th>
            <th>Visibility</th>
            <th>Updated</th>
            <th style={{ width: 120 }} />
          </tr>
        </thead>
        <tbody>
          {docs.map(document => {
            const folderNames = (document.folders || []).map(folderId => folders.find(folder => folder.id === folderId)?.name || folderId).filter(Boolean)
            const selected = selectedSlugs.has(document.slug)
            return (
              <tr key={document.slug}>
                <td>
                  <div className={`admin-table-check dm-sel-check${selected ? ' checked' : ''}`} data-slug={document.slug} onClick={() => onSelect(document.slug)}>
                    <i className="fa-solid fa-circle-check" />
                  </div>
                </td>
                <td><code>{document.slug}</code></td>
                <td>{titleText(document)}</td>
                <td>
                  {folderNames.length > 0 ? folderNames.map(name => <span className="doc-folder-badge" key={name}>{name}</span>) : <span style={{ color: 'var(--a-text-3)' }}>-</span>}
                </td>
                <td>{visibilityBadge(document.visibility)}</td>
                <td className="col-mono">{new Date(document.updatedAt).toLocaleDateString()}</td>
                <td>
                  <button className="admin-btn admin-btn-secondary admin-btn-xs dm-edit-btn" type="button" data-slug={document.slug} title="Edit" onClick={() => onEdit(document.slug)}><i className="fa-solid fa-pen" /></button>
                  <button className="admin-btn admin-btn-secondary admin-btn-xs dm-view-btn" type="button" data-slug={document.slug} title="View" onClick={() => onView(document.slug)}><i className="fa-solid fa-arrow-up-right-from-square" /></button>
                  <button className="admin-btn admin-btn-danger admin-btn-xs dm-del-btn" type="button" data-slug={document.slug} title="Delete" onClick={() => onDelete(document.slug)}><i className="fa-solid fa-trash" /></button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

interface DocumentEditorModalProps {
  existing: AdminDocument | null
  currentSection: Section
  folders: DocFolder[]
  onClose: () => void
  onSaved: () => void
}

function DocumentEditorModal({ existing, currentSection, folders, onClose, onSaved }: DocumentEditorModalProps): ReactElement {
  const now = new Date().toISOString().slice(0, 10)
  const defaultDisplay = makeDefaultDateDisplay()
  const meta = existing?.meta
  const raw = existing?.rawContent || { en: '', zh: '' }
  const seo = existing?.seo || { enabled: true, title: { en: '', zh: '' }, description: { en: '', zh: '' } }
  const [activeLang, setActiveLang] = useState<'en' | 'zh'>('en')
  const [sideBySide, setSideBySide] = useState(false)
  const [seoEnabled, setSeoEnabled] = useState(seo.enabled !== false)
  const [slug, setSlug] = useState(existing?.slug || '')
  const [section, setSection] = useState<Section>((existing?.section || currentSection) as Section)
  const [visibility, setVisibility] = useState<AdminDocument['visibility']>(existing?.visibility || 'public')
  const [selectedFolders, setSelectedFolders] = useState<string[]>(existing?.folders || [])
  const [titleEn, setTitleEn] = useState(typeof meta?.title === 'string' ? meta.title : meta?.title?.en || '')
  const [titleZh, setTitleZh] = useState(typeof meta?.title === 'string' ? meta.title : meta?.title?.zh || '')
  const [summaryEn, setSummaryEn] = useState(meta?.summary ? (typeof meta.summary === 'string' ? meta.summary : meta.summary.en) : '')
  const [summaryZh, setSummaryZh] = useState(meta?.summary ? (typeof meta.summary === 'string' ? meta.summary : meta.summary.zh) : '')
  const [eyebrowEn, setEyebrowEn] = useState(meta?.eyebrow ? (typeof meta.eyebrow === 'string' ? meta.eyebrow : meta.eyebrow.en) : '')
  const [eyebrowZh, setEyebrowZh] = useState(meta?.eyebrow ? (typeof meta.eyebrow === 'string' ? meta.eyebrow : meta.eyebrow.zh) : '')
  const [date, setDate] = useState(meta?.date || now)
  const [dateLabelEn, setDateLabelEn] = useState(meta?.dateLabel ? (typeof meta.dateLabel === 'string' ? meta.dateLabel : meta.dateLabel.en) : 'Last updated')
  const [dateLabelZh, setDateLabelZh] = useState(meta?.dateLabel ? (typeof meta.dateLabel === 'string' ? meta.dateLabel : meta.dateLabel.zh) : '最后更新')
  const [dateDisplayEn, setDateDisplayEn] = useState(meta?.dateDisplay ? (typeof meta.dateDisplay === 'string' ? meta.dateDisplay : meta.dateDisplay.en) : defaultDisplay.en)
  const [dateDisplayZh, setDateDisplayZh] = useState(meta?.dateDisplay ? (typeof meta.dateDisplay === 'string' ? meta.dateDisplay : meta.dateDisplay.zh) : defaultDisplay.zh)
  const [badges, setBadges] = useState((meta?.badges || []).join(', '))
  const [markdownEn, setMarkdownEn] = useState(raw.en)
  const [markdownZh, setMarkdownZh] = useState(raw.zh)
  const [seoTitleEn, setSeoTitleEn] = useState(seo.title?.en || '')
  const [seoTitleZh, setSeoTitleZh] = useState(seo.title?.zh || '')
  const [seoDescriptionEn, setSeoDescriptionEn] = useState(seo.description?.en || '')
  const [seoDescriptionZh, setSeoDescriptionZh] = useState(seo.description?.zh || '')
  const slugRef = useRef(slug)
  const sectionRef = useRef(section)
  const visibilityRef = useRef(visibility)
  const selectedFoldersRef = useRef(selectedFolders)
  const markdownEnRef = useRef(markdownEn)
  const markdownZhRef = useRef(markdownZh)
  const titleEnRef = useRef(titleEn)
  const titleZhRef = useRef(titleZh)
  const summaryEnRef = useRef(summaryEn)
  const summaryZhRef = useRef(summaryZh)

  function setSlugValue(value: string): void { slugRef.current = value; setSlug(value) }
  function setSectionValue(value: Section): void { sectionRef.current = value; setSection(value) }
  function setVisibilityValue(value: AdminDocument['visibility']): void { visibilityRef.current = value; setVisibility(value) }
  function setSelectedFolderValues(value: string[]): void { selectedFoldersRef.current = value; setSelectedFolders(value) }
  function setMarkdownEnValue(value: string): void { markdownEnRef.current = value; setMarkdownEn(value) }
  function setMarkdownZhValue(value: string): void { markdownZhRef.current = value; setMarkdownZh(value) }
  function setTitleEnValue(value: string): void { titleEnRef.current = value; setTitleEn(value) }
  function setTitleZhValue(value: string): void { titleZhRef.current = value; setTitleZh(value) }
  function setSummaryEnValue(value: string): void { summaryEnRef.current = value; setSummaryEn(value) }
  function setSummaryZhValue(value: string): void { summaryZhRef.current = value; setSummaryZh(value) }

  useEffect(() => {
    slugRef.current = slug
    sectionRef.current = section
    visibilityRef.current = visibility
    selectedFoldersRef.current = selectedFolders
    markdownEnRef.current = markdownEn
    markdownZhRef.current = markdownZh
    titleEnRef.current = titleEn
    titleZhRef.current = titleZh
    summaryEnRef.current = summaryEn
    summaryZhRef.current = summaryZh
  }, [markdownEn, markdownZh, section, selectedFolders, slug, summaryEn, summaryZh, titleEn, titleZh, visibility])

  async function saveDocument(): Promise<void> {
    try {
      const cleanSlug = slugRef.current.trim()
      if (!cleanSlug) {
        showToast('Slug is required', 'error')
        return
      }
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
        showToast('Slug: lowercase letters, digits, hyphens only', 'error')
        return
      }

      const metaData: IDocumentMeta = {
        title: { en: titleEnRef.current || cleanSlug, zh: titleZhRef.current || cleanSlug },
        summary: { en: summaryEnRef.current, zh: summaryZhRef.current },
        date,
        dateLabel: { en: dateLabelEn, zh: dateLabelZh },
        dateDisplay: { en: dateDisplayEn, zh: dateDisplayZh },
        eyebrow: { en: eyebrowEn, zh: eyebrowZh },
        badges: badges.split(',').map(item => item.trim()).filter(Boolean),
        items: meta?.items || [],
      }
      const document: AdminDocument = {
        slug: cleanSlug,
        meta: metaData,
        rawContent: { en: markdownEnRef.current, zh: markdownZhRef.current },
        section: sectionRef.current,
        visibility: visibilityRef.current,
        folders: selectedFoldersRef.current,
        seo: {
          enabled: seoEnabled,
          title: { en: seoTitleEn, zh: seoTitleZh },
          description: { en: seoDescriptionEn, zh: seoDescriptionZh },
        },
        createdAt: existing?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      await saveAdminDocument(document)
      showToast(`Document "${cleanSlug}" saved!`, 'success')
      onSaved()
    } catch (error) {
      console.error('[DocManager] Save failed:', error)
      showToast('Save failed', 'error')
    }
  }

  return (
    <div className="admin-modal-overlay" id="doc-overlay" onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <div className="admin-modal admin-modal-wide" style={{ maxWidth: 1050 }}>
        <div className="admin-modal-header">
          <h3>{existing ? 'Edit Document' : 'Create Document'}</h3>
          <button className="admin-modal-close" id="doc-close" type="button" onClick={onClose}><i className="fa-solid fa-xmark" /></button>
        </div>
        <div className="admin-modal-body" style={{ display: 'flex', gap: 20 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', gap: 4, marginBottom: 8, alignItems: 'center' }}>
              <button className={`admin-btn admin-btn-sm admin-btn-secondary doc-lang-tab${activeLang === 'en' ? ' active' : ''}`} type="button" data-lang="en" onClick={() => setActiveLang('en')}>EN</button>
              <button className={`admin-btn admin-btn-sm admin-btn-secondary doc-lang-tab${activeLang === 'zh' ? ' active' : ''}`} type="button" data-lang="zh" onClick={() => setActiveLang('zh')}>中文</button>
              <div style={{ flex: 1 }} />
              <button className="admin-btn admin-btn-sm admin-btn-secondary" id="doc-bilingual-btn" type="button" onClick={() => setSideBySide(value => !value)}><i className="fa-solid fa-columns" /> 双语对照</button>
            </div>
            <div className="doc-lang-panel" data-lang="en" style={{ display: activeLang === 'en' ? '' : 'none' }}>
              <div className="admin-modal-grid">
                <InputGroup id="doc-tEn" label="Title (EN)" value={titleEn} onChange={setTitleEnValue} />
                <InputGroup id="doc-ebEn" label="Eyebrow (EN)" value={eyebrowEn} onChange={setEyebrowEn} placeholder="Optional pre-title" />
              </div>
              <TextAreaGroup id="doc-sEn" label="Summary (EN)" value={summaryEn} onChange={setSummaryEnValue} rows={1} />
              <InputGroup id="doc-dlEn" label="Date Label (EN)" value={dateLabelEn} onChange={setDateLabelEn} />
              <InputGroup id="doc-ddEn" label="Date Display (EN)" value={dateDisplayEn} onChange={setDateDisplayEn} placeholder="e.g. May 21, 2026" />
            </div>
            <div className="doc-lang-panel" data-lang="zh" style={{ display: activeLang === 'zh' ? '' : 'none' }}>
              <div className="admin-modal-grid">
                <InputGroup id="doc-tZh" label="标题 (中文)" value={titleZh} onChange={setTitleZhValue} />
                <InputGroup id="doc-ebZh" label="眉题 (中文)" value={eyebrowZh} onChange={setEyebrowZh} placeholder="可选前置标题" />
              </div>
              <TextAreaGroup id="doc-sZh" label="摘要 (中文)" value={summaryZh} onChange={setSummaryZhValue} rows={1} />
              <InputGroup id="doc-dlZh" label="日期标签 (中文)" value={dateLabelZh} onChange={setDateLabelZh} />
              <InputGroup id="doc-ddZh" label="日期显示 (中文)" value={dateDisplayZh} onChange={setDateDisplayZh} placeholder="如：2026年5月21日" />
            </div>
            <div className="admin-modal-grid" style={{ marginTop: 12 }}>
              <div className="admin-input-group">
                <label htmlFor="doc-slug">Slug *</label>
                <input className="admin-input" id="doc-slug" value={slug} placeholder="my-document" readOnly={!!existing} onInput={event => setSlugValue(event.currentTarget.value)} />
                <span style={{ fontSize: '0.68rem', color: 'var(--a-text-3)' }}>URL: <b id="doc-slug-prev">docs.menggekkd.me/{section}/{slug || '...'}</b></span>
              </div>
              <div className="admin-input-group"><label htmlFor="doc-date">Date</label><input type="date" className="admin-input" id="doc-date" value={date} onInput={event => setDate(event.currentTarget.value)} /></div>
              <div className="admin-input-group">
                <label htmlFor="doc-section">Section</label>
                <select className="admin-input" id="doc-section" value={section} onChange={event => setSectionValue(event.currentTarget.value as Section)}>
                  {SECTIONS.map(item => <option key={item} value={item}>{sectionLabel(item)}</option>)}
                </select>
              </div>
              <div className="admin-input-group">
                <label htmlFor="doc-visibility">Visibility</label>
                <select className="admin-input" id="doc-visibility" value={visibility} onChange={event => setVisibilityValue(event.currentTarget.value as AdminDocument['visibility'])}>
                  <option value="public">Public</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="private">Private</option>
                </select>
              </div>
              <div className="admin-input-group">
                <label htmlFor="doc-folders">Folders</label>
                <select className="admin-input" id="doc-folders" multiple style={{ minHeight: 80 }} value={selectedFolders} onChange={event => setSelectedFolderValues(Array.from(event.currentTarget.selectedOptions).map(option => option.value))}>
                  {folders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
                </select>
                <span style={{ fontSize: '0.68rem', color: 'var(--a-text-3)' }}>Ctrl+Click to select multiple</span>
              </div>
              <InputGroup id="doc-badges" label="Badges (comma)" value={badges} onChange={setBadges} placeholder="e.g. Internal, Draft" />
            </div>
            <div style={{ marginTop: 12, padding: 12, background: 'var(--a-glass)', borderRadius: 'var(--a-radius)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--a-text-3)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>SEO Settings</span>
                <div className="admin-checkbox" style={{ cursor: 'pointer' }} id="doc-seo-enabled-wrap" onClick={() => setSeoEnabled(value => !value)}>
                  <div className={`admin-table-check${seoEnabled ? ' checked' : ''}`} id="doc-seo-enabled"><i className="fa-solid fa-circle-check" /></div>
                  <label style={{ cursor: 'pointer', fontSize: '0.78rem' }}>Enable SEO indexing</label>
                </div>
              </div>
              <div id="doc-seo-fields" style={{ display: seoEnabled ? '' : 'none' }}>
                <div className="admin-modal-grid">
                  <InputGroup id="doc-seo-title-en" label="SEO Title (EN)" value={seoTitleEn} onChange={setSeoTitleEn} />
                  <InputGroup id="doc-seo-title-zh" label="SEO Title (ZH)" value={seoTitleZh} onChange={setSeoTitleZh} />
                </div>
                <TextAreaGroup id="doc-seo-desc-en" label="SEO Description (EN)" value={seoDescriptionEn} onChange={setSeoDescriptionEn} rows={1} />
                <TextAreaGroup id="doc-seo-desc-zh" label="SEO Description (ZH)" value={seoDescriptionZh} onChange={setSeoDescriptionZh} rows={1} />
                <div id="doc-seo-preview" style={{ marginTop: 8, padding: 10, background: 'var(--a-bg)', borderRadius: 6, fontFamily: 'Arial,sans-serif' }}>
                  <div style={{ fontSize: '0.68rem', color: 'var(--a-text-3)', marginBottom: 4 }}><i className="fa-solid fa-magnifying-glass" /> SEO Preview</div>
                  <div style={{ fontSize: '0.88rem', color: '#1a0dab', fontWeight: 600, marginBottom: 2 }} id="doc-seo-preview-title">{seoTitleEn || titleEn || slug || 'Document Title'}</div>
                  <div style={{ fontSize: '0.76rem', color: '#006621' }} id="doc-seo-preview-url">docs.menggekkd.me/{section}/{slug || 'your-slug'}</div>
                  <div style={{ fontSize: '0.74rem', color: '#545454', lineHeight: 1.4 }} id="doc-seo-preview-desc">{seoDescriptionEn || summaryEn || ''}</div>
                </div>
              </div>
            </div>
            <div className="admin-editor-wrap" id="doc-editor-wrap" style={{ minHeight: 350, marginTop: 12, gridTemplateRows: sideBySide ? '1fr 1fr' : '1fr' }}>
              <EditorPane id="doc-editor-pane-en" title="Editor (EN)" visible={sideBySide || activeLang === 'en'} textareaId="doc-md-en" value={markdownEn} onChange={setMarkdownEnValue} />
              <EditorPane id="doc-editor-pane-zh" title="Editor (中文)" visible={sideBySide || activeLang === 'zh'} textareaId="doc-md-zh" value={markdownZh} onChange={setMarkdownZhValue} />
              <PreviewPane id="doc-preview-pane-en" title="Preview (EN)" visible={sideBySide || activeLang === 'en'} previewId="doc-prev-en" markdown={markdownEn} />
              <PreviewPane id="doc-preview-pane-zh" title="Preview (中文)" visible={sideBySide || activeLang === 'zh'} previewId="doc-prev-zh" markdown={markdownZh} />
            </div>
          </div>
        </div>
        <div className="admin-modal-actions">
          <button className="admin-btn admin-btn-secondary" id="doc-cancel" type="button" onClick={onClose}>Cancel</button>
          <button className="admin-btn admin-btn-primary" id="doc-save" type="button" onClick={() => void saveDocument()}><i className="fa-solid fa-floppy-disk" /> Save & Publish</button>
        </div>
      </div>
    </div>
  )
}

interface InputGroupProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

function InputGroup({ id, label, value, onChange, placeholder }: InputGroupProps): ReactElement {
  return (
    <div className="admin-input-group">
      <label htmlFor={id}>{label}</label>
      <input className="admin-input" id={id} value={value} placeholder={placeholder} onInput={event => onChange(event.currentTarget.value)} />
    </div>
  )
}

interface TextAreaGroupProps extends InputGroupProps {
  rows: number
}

function TextAreaGroup({ id, label, value, onChange, placeholder, rows }: TextAreaGroupProps): ReactElement {
  return (
    <div className="admin-input-group">
      <label htmlFor={id}>{label}</label>
      <textarea className="admin-input" id={id} rows={rows} value={value} placeholder={placeholder} onInput={event => onChange(event.currentTarget.value)} />
    </div>
  )
}

interface EditorPaneProps {
  id: string
  title: string
  visible: boolean
  textareaId: string
  value: string
  onChange: (value: string) => void
}

function EditorPane({ id, title, visible, textareaId, value, onChange }: EditorPaneProps): ReactElement {
  return (
    <div className="admin-editor-pane" id={id} style={{ display: visible ? '' : 'none' }}>
      <div className="admin-editor-pane-header">{title}</div>
      <textarea className="admin-editor-textarea" id={textareaId} value={value} onInput={event => onChange(event.currentTarget.value)} />
    </div>
  )
}

interface PreviewPaneProps {
  id: string
  title: string
  visible: boolean
  previewId: string
  markdown: string
}

function PreviewPane({ id, title, visible, previewId, markdown }: PreviewPaneProps): ReactElement {
  return (
    <div className="admin-editor-pane" id={id} style={{ display: visible ? '' : 'none' }}>
      <div className="admin-editor-pane-header">{title}</div>
      <div className="admin-editor-preview" id={previewId} dangerouslySetInnerHTML={{ __html: markdownToHtml(markdown) }} />
    </div>
  )
}

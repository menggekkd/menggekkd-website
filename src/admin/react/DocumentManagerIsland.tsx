import { useMemo, useState, type ReactElement } from 'react'
import {
  deleteAdminDocument,
  deleteDocFolder,
  fetchDocFolders,
  getAdminDocuments,
  renameDocFolder,
  saveAdminDocument,
  saveDocFolders,
  type DocFolder,
} from '../data/bridge.ts'
import { showToast } from '../components/Toast.ts'
import { DocumentEditorModal } from './document-manager/DocumentEditorModal.tsx'
import { DocumentList } from './document-manager/DocumentList.tsx'
import { FolderTree } from './document-manager/FolderTree.tsx'
import { sectionIcon, sectionLabel, titleText } from './document-manager/helpers.tsx'
import { SectionTabs } from './document-manager/SectionTabs.tsx'
import type { Section } from './document-manager/types.ts'
import { buildDocsDocumentHref } from '../../docs/routing.ts'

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
    try {
      await saveDocFolders(currentSection, nextFolders)
      setFolders(nextFolders)
      showToast(`Folder "${name}" created`, 'success')
    } catch (error) {
      console.error('[DocumentManager] Create folder failed:', error)
      showToast('Create folder failed', 'error')
    }
  }

  async function clearFolders(): Promise<void> {
    if (!window.confirm(`Delete ALL folders in ${sectionLabel(currentSection)}? This cannot be undone.`)) return
    try {
      await saveDocFolders(currentSection, [])
      setFolders([])
      showToast('All folders cleared', 'success')
    } catch (error) {
      console.error('[DocumentManager] Clear folders failed:', error)
      showToast('Clear folders failed', 'error')
    }
  }

  async function renameFolder(folderId: string): Promise<void> {
    const folder = folders.find(item => item.id === folderId)
    const name = window.prompt('New name:', folder?.name)
    if (!name || name === folder?.name) return
    try {
      const renamed = await renameDocFolder(folderId, name)
      if (!renamed) throw new Error('Rename failed')
      setFolders(await fetchDocFolders(currentSection))
      showToast('Renamed', 'success')
    } catch (error) {
      console.error('[DocumentManager] Rename folder failed:', error)
      showToast('Rename failed', 'error')
    }
  }

  async function removeFolder(folderId: string): Promise<void> {
    if (!window.confirm('Delete this folder and its sub-folders?')) return
    try {
      const deleted = await deleteDocFolder(folderId)
      if (!deleted) throw new Error('Delete failed')
      setFolders(await fetchDocFolders(currentSection))
      showToast('Folder deleted', 'success')
    } catch (error) {
      console.error('[DocumentManager] Delete folder failed:', error)
      showToast('Delete folder failed', 'error')
    }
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
    try {
      await deleteAdminDocument(slug)
      showToast('Deleted', 'success')
      refresh()
    } catch (error) {
      console.error('[DocumentManager] Delete document failed:', error)
      showToast('Delete failed', 'error')
    }
  }

  async function viewDocument(slug: string): Promise<void> {
    const document = getAdminDocuments().find(item => item.slug === slug)
    const section = document?.section || 'docs'
    window.open(buildDocsDocumentHref(section, slug), '_blank')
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
    try {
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
    } catch (error) {
      console.error('[DocumentManager] Move documents failed:', error)
      showToast('Move failed', 'error')
    }
  }

  async function batchDelete(): Promise<void> {
    if (!window.confirm(`Delete ${selectedSlugs.size} document(s)?`)) return
    try {
      for (const slug of selectedSlugs) await deleteAdminDocument(slug)
      setSelectedSlugs(new Set())
      showToast('Deleted', 'success')
      refresh()
    } catch (error) {
      console.error('[DocumentManager] Batch delete failed:', error)
      showToast('Delete failed', 'error')
    }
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
          <SectionTabs currentSection={currentSection} onSwitchSection={section => void switchSection(section)} />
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
          <FolderTree
            folders={filteredFolders}
            currentFolderId={currentFolderId}
            onSelectFolder={setCurrentFolderId}
            onRenameFolder={folderId => void renameFolder(folderId)}
            onCreateSubfolder={folderId => void createFolder(folderId)}
            onDeleteFolder={folderId => void removeFolder(folderId)}
          />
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

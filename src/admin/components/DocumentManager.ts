/**
 * DocumentManager — File-system style document management
 * ─────────────────────────────────────────────────────────────────────────────
 * Modeled after ImageManager: folder tree sidebar + document list.
 * Sections: Docs | Blog | Wiki | Lab | Projects
 */
import {
  getAdminDocuments, saveAdminDocument, deleteAdminDocument,
  fetchDocFolders, saveDocFolders, renameDocFolder, deleteDocFolder,
  type AdminDocument, type DocFolder,
} from '../data/bridge.ts'
import type { IDocumentMeta } from '../../data/document.ts'
import { showToast } from './Toast.ts'

function getContainer(): HTMLElement { return document.getElementById('doc-editor-container')!.parentElement! }


// ══════════════════════════════════════════════════════════════════════════════
// State
// ══════════════════════════════════════════════════════════════════════════════

const SECTIONS = ['docs', 'blog', 'wiki', 'lab', 'projects'] as const
type Section = typeof SECTIONS[number]

let currentSection: Section = 'docs'
let currentFolderId = ''
let folderSearchQuery = ''
let docSearchQuery = ''

function renderMD(md: string): string {
  return md.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>').replace(/^## (.+)$/gm, '<h2>$1</h2>').replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>')
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">')
    .replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>').replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>')
}

// ══════════════════════════════════════════════════════════════════════════════
// Entry
// ══════════════════════════════════════════════════════════════════════════════

export async function renderDocumentManager(container: HTMLElement): Promise<void> {
  const docs = getAdminDocuments()
  const folders = await fetchDocFolders(currentSection)

  container.innerHTML = `
    <div class="admin-im-layout">
      <!-- Sidebar: Sections + Folders -->
      <aside class="admin-im-sidebar" id="dm-sidebar">
        <div class="admin-im-sidebar-header">
          <h4><i class="fa-solid fa-layer-group"></i> Sections</h4>
        </div>
        <div style="display:flex;flex-direction:column;gap:2px;margin-bottom:12px" id="dm-section-list">
          ${SECTIONS.map(s => `
            <button class="admin-im-folder-item${s === currentSection ? ' active' : ''}" data-section="${s}" style="justify-content:flex-start;gap:8px;padding:6px 10px">
              <span><i class="${sectionIcon(s)}"></i></span><span>${sectionLabel(s)}</span>
            </button>
          `).join('')}
        </div>
        <div class="admin-im-sidebar-header">
          <h4><i class="fa-solid fa-folder-tree"></i> Folders</h4>
          <div style="display:flex;gap:4px">
            <button class="admin-btn-icon" id="dm-folder-add" title="New Folder"><i class="fa-solid fa-plus"></i></button>
            <button class="admin-btn-icon" id="dm-folder-clear" title="Clear All Folders" style="color:var(--a-danger)"><i class="fa-solid fa-trash-can"></i></button>
          </div>
        </div>
        <div class="admin-im-sidebar-search">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input class="admin-search-input" id="dm-folder-search" type="text" placeholder="Filter folders..." />
        </div>
        <ul class="admin-im-folder-tree" id="dm-folder-tree"></ul>
      </aside>
      <!-- Main: Documents -->
      <main class="admin-im-main">
        <div class="admin-card" style="flex:1;display:flex;flex-direction:column">
          <div class="admin-card-header">
            <h3 style="flex-shrink:0"><i class="fa-solid fa-file-lines"></i> <i class="${sectionIcon(currentSection)}"></i> ${sectionLabel(currentSection)}</h3>
            <div class="admin-toolbar" style="flex:1;justify-content:flex-end;gap:12px">
              <div class="admin-search-wrap">
                <i class="fa-solid fa-magnifying-glass"></i>
                <input class="admin-search-input" id="dm-search" type="text" placeholder="Search documents..." value="${escAttr(docSearchQuery)}" />
                ${docSearchQuery ? `<button class="admin-search-clear" id="dm-search-clear"><i class="fa-solid fa-xmark"></i></button>` : ''}
              </div>
              <span id="dm-count" style="font-size:0.82rem;color:var(--a-text-2)"></span>
              <button class="admin-btn admin-btn-primary admin-btn-sm" id="dm-new-btn"><i class="fa-solid fa-file-circle-plus"></i> Create</button>
            </div>
          </div>
          <!-- Batch bar -->
          <div class="admin-im-batch" id="dm-batch" style="display:none">
            <span id="dm-batch-count">0 selected</span>
            <button class="admin-btn admin-btn-sm" id="dm-batch-folder"><i class="fa-solid fa-folder-plus"></i> Add to Folder</button>
            <button class="admin-btn admin-btn-sm admin-btn-danger" id="dm-batch-del"><i class="fa-solid fa-trash"></i> Delete</button>
          </div>
          <div id="dm-list-container" style="flex:1;min-height:0"></div>
        </div>
      </main>
    </div>
    <div id="doc-editor-container"></div>`

  renderFolderTree(folders)
  renderDocList(docs, folders)
  bindEvents(container, folders)

  // Context menu on folders
  setupFolderContextMenu(folders)
}

// ══════════════════════════════════════════════════════════════════════════════
// Render helpers
// ══════════════════════════════════════════════════════════════════════════════

function sectionIcon(s: string): string {
  const m: Record<string, string> = { docs: 'fa-solid fa-file-lines', blog: 'fa-solid fa-pen-to-square', wiki: 'fa-solid fa-book', lab: 'fa-solid fa-flask', projects: 'fa-solid fa-cubes' }
  return m[s] || 'fa-solid fa-file-lines'
}
function sectionLabel(s: string): string {
  const m: Record<string, string> = { docs: 'Docs', blog: 'Blog', wiki: 'Wiki', lab: 'Lab', projects: 'Projects' }
  return m[s] || s
}

function renderFolderTree(folders: DocFolder[]): void {
  const tree = document.getElementById('dm-folder-tree')!
  const query = folderSearchQuery.toLowerCase()

  // Build tree: root nodes (no parent), each with children array
  interface TreeNode { folder: DocFolder; children: TreeNode[]; depth: number }
  const buildTree = (parentId: string | null, depth: number): TreeNode[] => {
    return folders
      .filter(f => f.parentId === parentId)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(f => ({ folder: f, children: buildTree(f.id, depth + 1), depth }))
  }

  // Check if a node or any descendant matches the search query
  const nodeMatchesQuery = (node: TreeNode): boolean => {
    if (!query) return true
    if (node.folder.name.toLowerCase().includes(query)) return true
    return node.children.some(nodeMatchesQuery)
  }

  const roots = buildTree(null, 0).filter(nodeMatchesQuery)

  // Flatten visible tree (only expanded nodes' children are shown)
  // For now, show all levels expanded
  const flattenTree = (nodes: TreeNode[]): TreeNode[] => {
    const result: TreeNode[] = []
    for (const node of nodes) {
      result.push(node)
      if (node.children.length > 0) {
        result.push(...flattenTree(node.children))
      }
    }
    return result
  }

  const flatNodes = flattenTree(roots)

  tree.innerHTML = (flatNodes.length > 0
    ? `<li class="admin-im-folder-item${!currentFolderId ? ' active' : ''}" data-folder-id="" style="padding-left:12px;cursor:pointer">
        <span style="width:14px;flex-shrink:0"></span>
        <i class="fa-solid fa-layer-group" style="font-size:0.85rem;color:var(--a-accent);flex-shrink:0"></i>
        <span style="flex:1;font-weight:600">All Documents</span>
      </li>` + flatNodes.map(n => {
        const f = n.folder
        const indent = 12 + n.depth * 20
        const hasChildren = n.children.length > 0
        const isActive = f.id === currentFolderId
        return `
          <li class="admin-im-folder-item${isActive ? ' active' : ''}" data-folder-id="${f.id}" style="padding-left:${indent}px;cursor:pointer">
            ${hasChildren
              ? `<i class="fa-solid fa-chevron-down dm-folder-chevron" style="font-size:0.6rem;width:14px;flex-shrink:0;transition:transform .15s;color:var(--a-text-3)"></i>`
              : `<span style="width:14px;flex-shrink:0"></span>`}
            <i class="fa-solid fa-folder${isActive ? '-open' : ''}" style="font-size:0.85rem;color:var(--a-accent);flex-shrink:0"></i>
            <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(f.name)}</span>
            ${hasChildren ? `<span class="admin-im-folder-count">${n.children.length}</span>` : ''}
          </li>`
      }).join('')
    : '<li style="padding:8px;color:var(--a-text-3);font-size:0.78rem">No folders</li>')

  // Click handler: select folder (filter documents)
  tree.querySelectorAll('.admin-im-folder-item').forEach(item => {
    item.addEventListener('click', () => {
      // Don't trigger if clicking chevron (future expand/collapse)
      currentFolderId = (item as HTMLElement).dataset.folderId || ''
      renderDocList(getAdminDocuments(), folders)
      renderFolderTree(folders)  // re-render to update active state
    })
  })
}

function renderDocList(docs: AdminDocument[], folders: DocFolder[]): void {
  const el = document.getElementById('dm-list-container')!
  const sectionDocs = docs.filter(d => d.section === currentSection)
  const folderFiltered = currentFolderId
    ? sectionDocs.filter(d => d.folders?.includes(currentFolderId))
    : sectionDocs
  const query = docSearchQuery.toLowerCase()
  const filtered = query
    ? folderFiltered.filter(d => {
        const title = typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || '')
        return title.toLowerCase().includes(query) || d.slug.toLowerCase().includes(query)
      })
    : folderFiltered

  const countEl = document.getElementById('dm-count')!
  countEl.textContent = `${filtered.length} document${filtered.length !== 1 ? 's' : ''}`

  if (filtered.length === 0) {
    el.innerHTML = `<div class="admin-empty-state">
      <i class="fa-solid fa-file-circle-plus"></i>
      <h3>No documents</h3>
      <p>Create your first document in ${sectionLabel(currentSection)}.</p>
      <button class="admin-btn admin-btn-primary" id="dm-empty-btn"><i class="fa-solid fa-plus"></i> Create</button>
    </div>`
    document.getElementById('dm-empty-btn')?.addEventListener('click', () => openEditor())
    return
  }

  // Breadcrumb
  let breadcrumb = ''
  if (currentFolderId) {
    const parts: DocFolder[] = []
    let fid: string | null = currentFolderId
    while (fid) {
      const f = folders.find(x => x.id === fid)
      if (!f) break
      parts.unshift(f)
      fid = f.parentId
    }
    breadcrumb = `<div style="margin-bottom:12px;font-size:0.78rem;color:var(--a-text-2)">
      <a href="#" class="dm-breadcrumb-link" data-folder="" style="color:var(--a-accent)">${sectionLabel(currentSection)}</a>
      ${parts.map(p => ` / <a href="#" class="dm-breadcrumb-link" data-folder="${p.id}" style="color:var(--a-accent)">${escHtml(p.name)}</a>`).join('')}
    </div>`
  }

  el.innerHTML = `
    ${breadcrumb}
    <div class="admin-table-wrap"><table class="admin-table">
      <thead><tr><th style="width:40px"><div class="admin-table-check dm-sel-all" id="dm-sel-all"><i class="fa-solid fa-circle-check"></i></div></th><th>Slug</th><th>Title</th><th>Folders</th><th>Visibility</th><th>Updated</th><th style="width:120px"></th></tr></thead>
      <tbody>${filtered.map(d => {
        const folderNames = (d.folders || []).map(fid => folders.find(f => f.id === fid)?.name || fid).filter(Boolean)
        return `
        <tr>
          <td><div class="admin-table-check dm-sel-check" data-slug="${d.slug}"><i class="fa-solid fa-circle-check"></i></div></td>
          <td><code>${d.slug}</code></td>
          <td>${escHtml(typeof d.meta.title === 'string' ? d.meta.title : (d.meta.title?.en || d.slug))}</td>
          <td>${folderNames.map(n => `<span class="doc-folder-badge">${escHtml(n)}</span>`).join(' ') || '<span style="color:var(--a-text-3)">—</span>'}</td>
          <td>${visibilityBadge(d.visibility)}</td>
          <td class="col-mono">${new Date(d.updatedAt).toLocaleDateString()}</td>
          <td>
            <button class="admin-btn admin-btn-secondary admin-btn-xs dm-edit-btn" data-slug="${d.slug}" title="Edit"><i class="fa-solid fa-pen"></i></button>
            <button class="admin-btn admin-btn-secondary admin-btn-xs dm-view-btn" data-slug="${d.slug}" title="View"><i class="fa-solid fa-arrow-up-right-from-square"></i></button>
            <button class="admin-btn admin-btn-danger admin-btn-xs dm-del-btn" data-slug="${d.slug}" title="Delete"><i class="fa-solid fa-trash"></i></button>
          </td>
        </tr>`
      }).join('')}
      </tbody>
    </table></div>`

  bindDocRowEvents(getContainer(), folders)
  bindSelectAll()
}

function visibilityBadge(v: string): string {
  const m: Record<string, string> = {
    public: '<span style="color:var(--a-success);font-size:0.75rem"><i class="fa-solid fa-globe"></i> Public</span>',
    unlisted: '<span style="color:var(--a-warning);font-size:0.75rem"><i class="fa-solid fa-link"></i> Unlisted</span>',
    private: '<span style="color:var(--a-danger);font-size:0.75rem"><i class="fa-solid fa-lock"></i> Private</span>',
  }
  return m[v] || v
}

// ══════════════════════════════════════════════════════════════════════════════
// Event bindings
// ══════════════════════════════════════════════════════════════════════════════

let selectedSlugs: Set<string> = new Set()

function bindEvents(_container: HTMLElement, folders: DocFolder[]): void {
  // Section switcher
  document.querySelectorAll('#dm-section-list [data-section]').forEach(btn => {
    btn.addEventListener('click', async () => {
      currentSection = (btn.getAttribute('data-section') || 'docs') as Section
      currentFolderId = ''
      docSearchQuery = ''
      await renderDocumentManager(getContainer())
    })
  })

  // Breadcrumb click
  document.getElementById('dm-list-container')?.addEventListener('click', (e) => {
    const link = (e.target as HTMLElement).closest('.dm-breadcrumb-link') as HTMLElement | null
    if (link) {
      currentFolderId = link.dataset.folder || ''
      const docs = getAdminDocuments()
      renderDocList(docs, folders)
      renderFolderTree(folders)
    }
  })

  // New folder
  document.getElementById('dm-folder-add')?.addEventListener('click', async () => {
    const name = prompt('Folder name:')
    if (!name) return
    const id = crypto.randomUUID()
    const newFolders = [...folders, { id, section: currentSection, name, parentId: currentFolderId || null, createdAt: new Date().toISOString() }]
    await saveDocFolders(currentSection, newFolders)
    showToast(`Folder "${name}" created`, 'success')
    await renderDocumentManager(getContainer())
  })

  // Clear all folders
  document.getElementById('dm-folder-clear')?.addEventListener('click', async () => {
    if (!confirm(`Delete ALL folders in ${sectionLabel(currentSection)}? This cannot be undone.`)) return
    await saveDocFolders(currentSection, [])
    showToast('All folders cleared', 'success')
    await renderDocumentManager(getContainer())
  })

  // New document
  document.getElementById('dm-new-btn')?.addEventListener('click', () => openEditor(undefined, folders))
  document.getElementById('dm-empty-btn')?.addEventListener('click', () => openEditor(undefined, folders))

  // Search
  document.getElementById('dm-search')?.addEventListener('input', (e) => {
    docSearchQuery = (e.target as HTMLInputElement).value
    renderDocList(getAdminDocuments(), folders)
  })
  document.getElementById('dm-search-clear')?.addEventListener('click', () => {
    docSearchQuery = ''
    renderDocList(getAdminDocuments(), folders)
  })

  // Folder search
  document.getElementById('dm-folder-search')?.addEventListener('input', (e) => {
    folderSearchQuery = (e.target as HTMLInputElement).value
    renderFolderTree(folders)
  })

  // Batch select
  selectedSlugs.clear()
}

function bindDocRowEvents(_container: HTMLElement, folders: DocFolder[]): void {
  // Selection checkboxes — toggle .checked class for visual highlight
  document.querySelectorAll('.dm-sel-check').forEach(el => {
    el.addEventListener('click', () => {
      const slug = (el as HTMLElement).dataset.slug!
      if (selectedSlugs.has(slug)) {
        selectedSlugs.delete(slug)
        el.classList.remove('checked')
      } else {
        selectedSlugs.add(slug)
        el.classList.add('checked')
      }
      updateBatchBar()
      updateSelectAllState()
    })
  })

  // Edit
  document.querySelectorAll('.dm-edit-btn').forEach(b =>
    b.addEventListener('click', () => openEditor(b.getAttribute('data-slug')!, folders)))

  // View on docs
  document.querySelectorAll('.dm-view-btn').forEach(b =>
    b.addEventListener('click', () => {
      const doc = getAdminDocuments().find(d => d.slug === b.getAttribute('data-slug'))
      const sec = doc?.section || 'docs'
      window.open(`https://docs.menggekkd.me/${sec}/${b.getAttribute('data-slug')}`, '_blank')
    }))

  // Delete
  document.querySelectorAll('.dm-del-btn').forEach(b =>
    b.addEventListener('click', async () => {
      const slug = b.getAttribute('data-slug')!
      if (!confirm(`Delete "${slug}"?`)) return
      await deleteAdminDocument(slug)
      showToast('Deleted', 'success')
      await renderDocumentManager(getContainer())
    }))

  // Batch: Add to folder
  document.getElementById('dm-batch-folder')?.addEventListener('click', async () => {
    const fid = prompt('Folder ID (copy from folder tree):')
    if (!fid || selectedSlugs.size === 0) return
    const docs = getAdminDocuments()
    for (const slug of selectedSlugs) {
      const doc = docs.find(d => d.slug === slug)
      if (doc && !doc.folders.includes(fid)) {
        doc.folders = [...doc.folders, fid]
        await saveAdminDocument(doc)
      }
    }
    selectedSlugs.clear()
    showToast('Documents moved', 'success')
    await renderDocumentManager(getContainer())
  })

  // Batch: Delete
  document.getElementById('dm-batch-del')?.addEventListener('click', async () => {
    if (!confirm(`Delete ${selectedSlugs.size} document(s)?`)) return
    for (const slug of selectedSlugs) await deleteAdminDocument(slug)
    selectedSlugs.clear()
    showToast('Deleted', 'success')
    await renderDocumentManager(getContainer())
  })
}

function updateBatchBar(): void {
  const bar = document.getElementById('dm-batch')!
  const countEl = document.getElementById('dm-batch-count')!
  if (selectedSlugs.size > 0) {
    bar.style.display = 'flex'
    countEl.textContent = `${selectedSlugs.size} selected`
  } else {
    bar.style.display = 'none'
  }
}

function updateSelectAllState(): void {
  const selAll = document.getElementById('dm-sel-all')
  if (!selAll) return
  const checks = document.querySelectorAll<HTMLElement>('.dm-sel-check')
  if (checks.length === 0) { selAll.classList.remove('checked'); return }
  const allChecked = [...checks].every(c => c.classList.contains('checked'))
  selAll.classList.toggle('checked', allChecked)
}

function bindSelectAll(): void {
  const selAll = document.getElementById('dm-sel-all')
  if (!selAll) return
  selAll.addEventListener('click', () => {
    const checks = document.querySelectorAll<HTMLElement>('.dm-sel-check')
    const allChecked = [...checks].every(c => c.classList.contains('checked'))
    if (allChecked) {
      // Deselect all
      checks.forEach(c => { c.classList.remove('checked'); selectedSlugs.delete(c.dataset.slug!) })
      selAll.classList.remove('checked')
    } else {
      // Select all
      checks.forEach(c => { c.classList.add('checked'); selectedSlugs.add(c.dataset.slug!) })
      selAll.classList.add('checked')
    }
    updateBatchBar()
  })
}

// ══════════════════════════════════════════════════════════════════════════════
// Folder context menu (event delegation on parent — survives tree re-renders)
// ══════════════════════════════════════════════════════════════════════════════

let _ctxMenuCleanup: (() => void) | null = null

function setupFolderContextMenu(folders: DocFolder[]): void {
  // Remove previous listener to avoid duplicates
  if (_ctxMenuCleanup) { _ctxMenuCleanup(); _ctxMenuCleanup = null }

  const tree = document.getElementById('dm-folder-tree')
  if (!tree) return

  const handler = async (e: Event) => {
    const evt = e as MouseEvent
    const item = (evt.target as HTMLElement).closest('.admin-im-folder-item') as HTMLElement | null
    if (!item) return
    const fid = item.dataset.folderId
    if (!fid) return  // "All Documents" has no folderId

    e.preventDefault()
    e.stopPropagation()

    const menu = document.createElement('div')
    menu.className = 'admin-context-menu'
    menu.style.cssText = `position:fixed;left:${evt.clientX}px;top:${evt.clientY}px;z-index:9999`
    menu.innerHTML = `
      <div class="admin-context-item" data-action="rename"><i class="fa-solid fa-pen"></i> Rename</div>
      <div class="admin-context-item" data-action="subfolder"><i class="fa-solid fa-folder-plus"></i> New Sub-folder</div>
      <div class="admin-context-item admin-context-item--danger" data-action="delete"><i class="fa-solid fa-trash"></i> Delete</div>
    `
    document.body.appendChild(menu)

    const close = () => { menu.remove(); document.removeEventListener('click', close, true) }
    setTimeout(() => document.addEventListener('click', close, true), 0)

    menu.addEventListener('click', (ev) => {
      const action = (ev.target as HTMLElement).closest('.admin-context-item')?.getAttribute('data-action')
      close()
      if (!action) return
      handleFolderAction(action, fid, folders)
    })
  }

  tree.addEventListener('contextmenu', handler)
  _ctxMenuCleanup = () => tree.removeEventListener('contextmenu', handler)
}

async function handleFolderAction(action: string, fid: string, folders: DocFolder[]): Promise<void> {
  if (action === 'rename') {
    const f = folders.find(x => x.id === fid)
    const newName = prompt('New name:', f?.name)
    if (newName && newName !== f?.name) {
      await renameDocFolder(fid, newName)
      showToast('Renamed', 'success')
      await renderDocumentManager(getContainer())
    }
  } else if (action === 'subfolder') {
    const name = prompt('Sub-folder name:')
    if (name) {
      const id = crypto.randomUUID()
      const newFolders = [...folders, { id, section: currentSection, name, parentId: fid, createdAt: new Date().toISOString() }]
      await saveDocFolders(currentSection, newFolders)
      showToast(`Folder "${name}" created`, 'success')
      await renderDocumentManager(getContainer())
    }
  } else if (action === 'delete') {
    if (confirm('Delete this folder and its sub-folders?')) {
      await deleteDocFolder(fid)
      showToast('Folder deleted', 'success')
      await renderDocumentManager(getContainer())
    }
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// Editor Modal (kept from previous version, with folder picker added)
// ══════════════════════════════════════════════════════════════════════════════

  function openEditor(editSlug?: string, folders?: DocFolder[]): void {
  const ec = document.getElementById('doc-editor-container')!
  const existing = editSlug ? getAdminDocuments().find(d => d.slug === editSlug) : null
  const now = new Date().toISOString().slice(0, 10)
  const allFolders = folders || []

  const meta = existing?.meta || {
    title: { en: '', zh: '' }, summary: { en: '', zh: '' }, date: now,
    dateLabel: { en: 'Last updated', zh: '最后更新' },
    dateDisplay: { en: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), zh: new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }) },
    badges: [], items: [],
  }

  const tEn = typeof meta.title === 'string' ? meta.title : (meta.title?.en ?? '')
  const tZh = typeof meta.title === 'string' ? meta.title : (meta.title?.zh ?? '')
  const sEn = meta.summary ? (typeof meta.summary === 'string' ? meta.summary : meta.summary.en) : ''
  const sZh = meta.summary ? (typeof meta.summary === 'string' ? meta.summary : meta.summary.zh) : ''
  const ebEn = meta.eyebrow ? (typeof meta.eyebrow === 'string' ? meta.eyebrow : meta.eyebrow.en) : ''
  const ebZh = meta.eyebrow ? (typeof meta.eyebrow === 'string' ? meta.eyebrow : meta.eyebrow.zh) : ''
  const dlEn = meta.dateLabel ? (typeof meta.dateLabel === 'string' ? meta.dateLabel : meta.dateLabel.en) : 'Last updated'
  const dlZh = meta.dateLabel ? (typeof meta.dateLabel === 'string' ? meta.dateLabel : meta.dateLabel.zh) : '最后更新'
  const ddEn = meta.dateDisplay ? (typeof meta.dateDisplay === 'string' ? meta.dateDisplay : meta.dateDisplay.en) : ''
  const ddZh = meta.dateDisplay ? (typeof meta.dateDisplay === 'string' ? meta.dateDisplay : meta.dateDisplay.zh) : ''
  const badges = (meta.badges || []).join(', ')
  const raw = existing?.rawContent || { en: '', zh: '' }
  const visibility: string = existing?.visibility || 'public'
  const section: string = existing?.section || currentSection
  const seoData = existing?.seo || { enabled: true, title: { en: '', zh: '' }, description: { en: '', zh: '' } }
  const docFolders = existing?.folders || []

  let curLang: 'en' | 'zh' = 'en'
  let sideBySide = false

  const folderOptions = allFolders.map(f =>
    `<option value="${f.id}" ${docFolders.includes(f.id) ? 'selected' : ''}>${escHtml(f.name)}</option>`
  ).join('')

  ec.innerHTML = `
    <div class="admin-modal-overlay" id="doc-overlay">
      <div class="admin-modal admin-modal-wide" style="max-width:1050px">
        <div class="admin-modal-header">
          <h3>${existing ? 'Edit Document' : 'Create Document'}</h3>
          <button class="admin-modal-close" id="doc-close"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="admin-modal-body" style="display:flex;gap:20px">
          <div style="flex:1;min-width:0">
            <div style="display:flex;gap:4px;margin-bottom:8px;align-items:center">
              <button class="admin-btn admin-btn-sm admin-btn-secondary doc-lang-tab active" data-lang="en">EN</button>
              <button class="admin-btn admin-btn-sm admin-btn-secondary doc-lang-tab" data-lang="zh">中文</button>
              <div style="flex:1"></div>
              <button class="admin-btn admin-btn-sm admin-btn-secondary" id="doc-bilingual-btn"><i class="fa-solid fa-columns"></i> 双语对照</button>
            </div>

            <div class="doc-lang-panel" data-lang="en">
              <div class="admin-modal-grid">
                <div class="admin-input-group"><label>Title (EN)</label><input class="admin-input" id="doc-tEn" value="${escHtml(tEn)}" /></div>
                <div class="admin-input-group"><label>Eyebrow (EN)</label><input class="admin-input" id="doc-ebEn" value="${escHtml(ebEn)}" placeholder="Optional pre-title" /></div>
              </div>
              <div class="admin-input-group"><label>Summary (EN)</label><textarea class="admin-input" id="doc-sEn" rows="1">${escHtml(sEn)}</textarea></div>
              <div class="admin-input-group"><label>Date Label (EN)</label><input class="admin-input" id="doc-dlEn" value="${escHtml(dlEn)}" /></div>
              <div class="admin-input-group"><label>Date Display (EN)</label><input class="admin-input" id="doc-ddEn" value="${escHtml(ddEn)}" placeholder="e.g. May 21, 2026" /></div>
            </div>

            <div class="doc-lang-panel" data-lang="zh" style="display:none">
              <div class="admin-modal-grid">
                <div class="admin-input-group"><label>标题 (中文)</label><input class="admin-input" id="doc-tZh" value="${escHtml(tZh)}" /></div>
                <div class="admin-input-group"><label>眉题 (中文)</label><input class="admin-input" id="doc-ebZh" value="${escHtml(ebZh)}" placeholder="可选前置标题" /></div>
              </div>
              <div class="admin-input-group"><label>摘要 (中文)</label><textarea class="admin-input" id="doc-sZh" rows="1">${escHtml(sZh)}</textarea></div>
              <div class="admin-input-group"><label>日期标签 (中文)</label><input class="admin-input" id="doc-dlZh" value="${escHtml(dlZh)}" /></div>
              <div class="admin-input-group"><label>日期显示 (中文)</label><input class="admin-input" id="doc-ddZh" value="${escHtml(ddZh)}" placeholder="如：2026年5月21日" /></div>
            </div>

            <div class="admin-modal-grid" style="margin-top:12px">
              <div class="admin-input-group"><label>Slug *</label><input class="admin-input" id="doc-slug" value="${existing?.slug || ''}" placeholder="my-document" ${existing ? 'readonly' : ''} />
                <span style="font-size:0.68rem;color:var(--a-text-3)">URL: <b id="doc-slug-prev">docs.menggekkd.me/${section}/${existing?.slug || '...'}</b></span></div>
              <div class="admin-input-group"><label>Date</label><input type="date" class="admin-input" id="doc-date" value="${meta.date || now}" /></div>
              <div class="admin-input-group"><label>Section</label><select class="admin-input" id="doc-section">
                ${SECTIONS.map(s => `<option value="${s}" ${section === s ? 'selected' : ''}><i class="${sectionIcon(s)}"></i> ${sectionLabel(s)}</option>`).join('')}
              </select></div>
              <div class="admin-input-group"><label>Visibility</label><select class="admin-input" id="doc-visibility">
                <option value="public" ${visibility === 'public' ? 'selected' : ''}><i class="fa-solid fa-globe"></i> Public</option>
                <option value="unlisted" ${visibility === 'unlisted' ? 'selected' : ''}><i class="fa-solid fa-link"></i> Unlisted</option>
                <option value="private" ${visibility === 'private' ? 'selected' : ''}><i class="fa-solid fa-lock"></i> Private</option>
              </select></div>
              <div class="admin-input-group"><label>Folders</label><select class="admin-input" id="doc-folders" multiple style="min-height:80px">${folderOptions}</select>
                <span style="font-size:0.68rem;color:var(--a-text-3)">Ctrl+Click to select multiple</span></div>
              <div class="admin-input-group"><label>Badges (comma)</label><input class="admin-input" id="doc-badges" value="${escHtml(badges)}" placeholder="e.g. Internal, Draft" /></div>
            </div>

            <div style="margin-top:12px;padding:12px;background:var(--a-glass);border-radius:var(--a-radius)">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
                <span style="font-size:0.72rem;font-weight:700;color:var(--a-text-3);text-transform:uppercase;letter-spacing:0.06em">SEO Settings</span>
                <div class="admin-checkbox" style="cursor:pointer" id="doc-seo-enabled-wrap">
                  <div class="admin-table-check${seoData.enabled !== false ? ' checked' : ''}" id="doc-seo-enabled"><i class="fa-solid fa-circle-check"></i></div>
                  <label style="cursor:pointer;font-size:0.78rem">Enable SEO indexing</label>
                </div>
              </div>
              <div id="doc-seo-fields" style="${seoData.enabled === false ? 'display:none' : ''}">
                <div class="admin-modal-grid">
                  <div class="admin-input-group"><label>SEO Title (EN)</label><input class="admin-input" id="doc-seo-title-en" value="${escHtml(seoData.title?.en || '')}" /></div>
                  <div class="admin-input-group"><label>SEO Title (ZH)</label><input class="admin-input" id="doc-seo-title-zh" value="${escHtml(seoData.title?.zh || '')}" /></div>
                </div>
                <div class="admin-input-group"><label>SEO Description (EN)</label><textarea class="admin-input" id="doc-seo-desc-en" rows="1">${escHtml(seoData.description?.en || '')}</textarea></div>
                <div class="admin-input-group"><label>SEO Description (ZH)</label><textarea class="admin-input" id="doc-seo-desc-zh" rows="1">${escHtml(seoData.description?.zh || '')}</textarea></div>
                <div id="doc-seo-preview" style="margin-top:8px;padding:10px;background:var(--a-bg);border-radius:6px;font-family:Arial,sans-serif">
                  <div style="font-size:0.68rem;color:var(--a-text-3);margin-bottom:4px"><i class="fa-solid fa-magnifying-glass"></i> SEO Preview</div>
                  <div style="font-size:0.88rem;color:#1a0dab;font-weight:600;margin-bottom:2px" id="doc-seo-preview-title">${escHtml(seoData.title?.en || tEn || existing?.slug || 'Document Title')}</div>
                  <div style="font-size:0.76rem;color:#006621" id="doc-seo-preview-url">docs.menggekkd.me/${section}/${existing?.slug || 'your-slug'}</div>
                  <div style="font-size:0.74rem;color:#545454;line-height:1.4" id="doc-seo-preview-desc">${escHtml(seoData.description?.en || sEn || '')}</div>
                </div>
              </div>
            </div>

            <div class="admin-editor-wrap" id="doc-editor-wrap" style="min-height:350px;margin-top:12px">
              <div class="admin-editor-pane" id="doc-editor-pane-en"><div class="admin-editor-pane-header">Editor (EN)</div><textarea class="admin-editor-textarea" id="doc-md-en"></textarea></div>
              <div class="admin-editor-pane" id="doc-editor-pane-zh" style="display:none"><div class="admin-editor-pane-header">Editor (中文)</div><textarea class="admin-editor-textarea" id="doc-md-zh"></textarea></div>
              <div class="admin-editor-pane" id="doc-preview-pane-en"><div class="admin-editor-pane-header">Preview (EN)</div><div class="admin-editor-preview" id="doc-prev-en"></div></div>
              <div class="admin-editor-pane" id="doc-preview-pane-zh" style="display:none"><div class="admin-editor-pane-header">Preview (中文)</div><div class="admin-editor-preview" id="doc-prev-zh"></div></div>
            </div>
          </div>
        </div>
        <div class="admin-modal-actions">
          <button class="admin-btn admin-btn-secondary" id="doc-cancel">Cancel</button>
          <button class="admin-btn admin-btn-primary" id="doc-save"><i class="fa-solid fa-floppy-disk"></i> Save & Publish</button>
        </div>
      </div>
    </div>`

  // ── Editor references + events ─────────────────────────────────────────
  const edEn = document.getElementById('doc-md-en') as HTMLTextAreaElement
  const edZh = document.getElementById('doc-md-zh') as HTMLTextAreaElement
  const prevEn = document.getElementById('doc-prev-en')!
  const prevZh = document.getElementById('doc-prev-zh')!
  edEn.value = raw.en; prevEn.innerHTML = '<p>' + renderMD(raw.en) + '</p>'
  edZh.value = raw.zh; prevZh.innerHTML = '<p>' + renderMD(raw.zh) + '</p>'
  edEn.addEventListener('input', () => { raw.en = edEn.value; prevEn.innerHTML = '<p>' + renderMD(edEn.value) + '</p>' })
  edZh.addEventListener('input', () => { raw.zh = edZh.value; prevZh.innerHTML = '<p>' + renderMD(edZh.value) + '</p>' })

  // Language tabs
  const langTabs = ec.querySelectorAll('.doc-lang-tab')
  const langPanels = ec.querySelectorAll('.doc-lang-panel')
  const epaneEn = document.getElementById('doc-editor-pane-en')!
  const epaneZh = document.getElementById('doc-editor-pane-zh')!
  const ppaneEn = document.getElementById('doc-preview-pane-en')!
  const ppaneZh = document.getElementById('doc-preview-pane-zh')!

  function applyLangView(): void {
    langTabs.forEach(b => b.classList.toggle('active', b.getAttribute('data-lang') === curLang))
    langPanels.forEach(p => { (p as HTMLElement).style.display = p.getAttribute('data-lang') === curLang ? '' : 'none' })
    if (sideBySide) {
      epaneEn.style.display = ''; epaneZh.style.display = ''; ppaneEn.style.display = ''; ppaneZh.style.display = ''
      const w = document.getElementById('doc-editor-wrap')!; w.style.gridTemplateColumns = '1fr 1fr'; w.style.gridTemplateRows = '1fr 1fr'
    } else {
      epaneEn.style.display = curLang === 'en' ? '' : 'none'; epaneZh.style.display = curLang === 'zh' ? '' : 'none'
      ppaneEn.style.display = curLang === 'en' ? '' : 'none'; ppaneZh.style.display = curLang === 'zh' ? '' : 'none'
      const w = document.getElementById('doc-editor-wrap')!; w.style.gridTemplateColumns = '1fr 1fr'; w.style.gridTemplateRows = '1fr'
    }
  }
  langTabs.forEach(btn => { btn.addEventListener('click', () => { curLang = (btn.getAttribute('data-lang') as 'en' | 'zh') || 'en'; applyLangView() }) })
  document.getElementById('doc-bilingual-btn')!.addEventListener('click', () => { sideBySide = !sideBySide; applyLangView() })
  applyLangView()

  // SEO toggle
  const seoCheckWrap = document.getElementById('doc-seo-enabled-wrap')!
  const seoCheck = document.getElementById('doc-seo-enabled')!
  const seoFields = document.getElementById('doc-seo-fields')!
  seoCheckWrap.addEventListener('click', () => { seoCheck.classList.toggle('checked'); seoFields.style.display = seoCheck.classList.contains('checked') ? '' : 'none'; updateSeoPreview() })

  function updateSeoPreview(): void {
    const t = (document.getElementById('doc-tEn') as HTMLInputElement)?.value
    const st = (document.getElementById('doc-seo-title-en') as HTMLInputElement)?.value
    const sd = (document.getElementById('doc-seo-desc-en') as HTMLTextAreaElement)?.value
    const s = (document.getElementById('doc-slug') as HTMLInputElement)?.value || 'slug'
    const sec = (document.getElementById('doc-section') as HTMLSelectElement)?.value || 'docs'
    const tel = document.getElementById('doc-seo-preview-title'); if (tel) tel.textContent = st || t || 'Document Title'
    const del = document.getElementById('doc-seo-preview-desc'); if (del) del.textContent = sd || ''
    const uel = document.getElementById('doc-seo-preview-url'); if (uel) uel.textContent = `docs.menggekkd.me/${sec}/${s}`
  }
  ;['doc-tEn', 'doc-sEn', 'doc-seo-title-en', 'doc-seo-desc-en', 'doc-slug', 'doc-section'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', updateSeoPreview)
  })

  // Slug preview
  if (!existing) {
    document.getElementById('doc-slug')?.addEventListener('input', e => {
      const sp = document.getElementById('doc-slug-prev')
      const sec = (document.getElementById('doc-section') as HTMLSelectElement)?.value || 'docs'
      if (sp) sp.textContent = `docs.menggekkd.me/${sec}/` + ((e.target as HTMLInputElement).value || '...')
    })
    document.getElementById('doc-section')?.addEventListener('change', () => {
      const sp = document.getElementById('doc-slug-prev')
      const sec = (document.getElementById('doc-section') as HTMLSelectElement)?.value || 'docs'
      const slug = (document.getElementById('doc-slug') as HTMLInputElement)?.value || '...'
      if (sp) sp.textContent = `docs.menggekkd.me/${sec}/${slug}`
    })
  }

  // Close
  const close = () => { ec.innerHTML = '' }
  document.getElementById('doc-close')?.addEventListener('click', close)
  document.getElementById('doc-cancel')?.addEventListener('click', close)
  document.getElementById('doc-overlay')?.addEventListener('click', e => { if (e.target === e.currentTarget) close() })

  // Save
  document.getElementById('doc-save')?.addEventListener('click', async () => {
    try {
      raw.en = edEn.value; raw.zh = edZh.value
      const slug = (document.getElementById('doc-slug') as HTMLInputElement).value.trim()
      if (!slug) { showToast('Slug is required', 'error'); return }
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) { showToast('Slug: lowercase letters, digits, hyphens only', 'error'); return }

      const secVal = (document.getElementById('doc-section') as HTMLSelectElement)?.value || 'docs'
      const visVal = (document.getElementById('doc-visibility') as HTMLSelectElement)?.value || 'public'
      const folderSelect = document.getElementById('doc-folders') as HTMLSelectElement
      const selectedFolders = Array.from(folderSelect?.selectedOptions || []).map(o => o.value)

      const metaData: IDocumentMeta = {
        title: { en: (document.getElementById('doc-tEn') as HTMLInputElement).value || slug, zh: (document.getElementById('doc-tZh') as HTMLInputElement).value || slug },
        summary: { en: (document.getElementById('doc-sEn') as HTMLTextAreaElement).value, zh: (document.getElementById('doc-sZh') as HTMLTextAreaElement).value },
        date: (document.getElementById('doc-date') as HTMLInputElement).value,
        dateLabel: { en: (document.getElementById('doc-dlEn') as HTMLInputElement).value, zh: (document.getElementById('doc-dlZh') as HTMLInputElement).value },
        dateDisplay: { en: (document.getElementById('doc-ddEn') as HTMLInputElement).value, zh: (document.getElementById('doc-ddZh') as HTMLInputElement).value },
        eyebrow: { en: (document.getElementById('doc-ebEn') as HTMLInputElement).value, zh: (document.getElementById('doc-ebZh') as HTMLInputElement).value },
        badges: (document.getElementById('doc-badges') as HTMLInputElement).value.split(',').map(s => s.trim()).filter(Boolean),
        items: meta.items || [],
      }

      const seoEnabledVal = document.getElementById('doc-seo-enabled')!.classList.contains('checked')
      const doc: AdminDocument = {
        slug, meta: metaData, rawContent: { en: raw.en, zh: raw.zh },
        section: secVal as AdminDocument['section'], visibility: visVal as AdminDocument['visibility'],
        folders: selectedFolders,
        seo: { enabled: seoEnabledVal, title: { en: (document.getElementById('doc-seo-title-en') as HTMLInputElement)?.value || '', zh: (document.getElementById('doc-seo-title-zh') as HTMLInputElement)?.value || '' }, description: { en: (document.getElementById('doc-seo-desc-en') as HTMLTextAreaElement)?.value || '', zh: (document.getElementById('doc-seo-desc-zh') as HTMLTextAreaElement)?.value || '' } },
        createdAt: existing?.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString(),
      }

      await saveAdminDocument(doc)
      showToast(`Document "${slug}" saved!`, 'success')
      close()
      await renderDocumentManager(getContainer())
    } catch (err) { console.error('[DocManager] Save failed:', err); showToast('Save failed', 'error') }
  })
}

// ══════════════════════════════════════════════════════════════════════════════
// Helpers
// ══════════════════════════════════════════════════════════════════════════════

function escHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}
function escAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

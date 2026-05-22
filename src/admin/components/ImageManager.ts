/**
 * ImageManager — Full-featured image hosting panel
 * ─────────────────────────────────────────────────────────────────────────────
 * Features:
 *   • Drag-drop upload with auto WebP compression
 *   • Auto aspect-ratio / dimension extraction
 *   • Folder tree sidebar
 *   • Multi-select with batch actions (move, delete, tag)
 *   • Right-click context menu per image
 *   • Inline metadata editing (alt, description, tags)
 *   • Admin lightbox for full-screen preview
 *   • Grid / list view toggle
 */

import {
  getCachedImages, getCachedFolders, initImageStore,
  uploadImagesToAPI, deleteImageViaAPI, updateImageViaAPI,
  removeLocalImage, updateLocalImage,
  moveImagesToFolder, addLocalFolder, removeLocalFolder,
  saveFoldersToAPI, removeImageFromFolder, renameFolderViaAPI,
} from '../utils/api.ts'
import type { ImageRecord } from '../utils/api.ts'
import { createContextMenu, type MenuItem } from './ContextMenu.ts'
import { openLightbox } from '../../components/Lightbox.ts'
import type { Artwork } from '../../data/artworks.ts'
import { showToast } from './Toast.ts'
import { getLocalized, getLang, type LocalizedString } from '../../data/i18n.ts'

// ══════════════════════════════════════════════════════════════════════════════
// State
// ══════════════════════════════════════════════════════════════════════════════

let selectedIds: Set<string> = new Set()
let currentFolder = ''   // '' = all / root
let viewMode: 'grid' | 'list' = 'grid'
let searchQuery = ''
let searchTimer: ReturnType<typeof setTimeout> | null = null
let folderSearchQuery = ''
let folderSearchTimer: ReturnType<typeof setTimeout> | null = null

const ctxMenu = createContextMenu()

// ══════════════════════════════════════════════════════════════════════════════
// Entry
// ══════════════════════════════════════════════════════════════════════════════

export async function renderImageManager(container: HTMLElement): Promise<void> {
  selectedIds.clear()
  await initImageStore()

  container.innerHTML = `
    <div class="admin-im-layout">
      <aside class="admin-im-sidebar" id="im-sidebar">
        <div class="admin-im-sidebar-header">
          <h4><i class="fa-solid fa-folder-tree"></i> Folders</h4>
          <button class="admin-btn-icon" id="im-folder-add" title="New Folder"><i class="fa-solid fa-plus"></i></button>
        </div>
        <div class="admin-im-sidebar-search">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input class="admin-search-input" id="im-folder-search" type="text" placeholder="Filter folders..." />
        </div>
        <ul class="admin-im-folder-tree" id="im-folder-tree"></ul>
      </aside>
      <main class="admin-im-main">
        <div class="admin-card" style="flex:1;display:flex;flex-direction:column">
          <div class="admin-card-header" style="flex-wrap:nowrap">
            <h3 style="flex-shrink:0"><i class="fa-solid fa-file-image"></i> <span id="im-title">Image Library</span></h3>
            <div class="admin-toolbar" style="flex:1;justify-content:flex-end;gap:12px">
              <div class="admin-search-wrap">
                <i class="fa-solid fa-magnifying-glass"></i>
                <input class="admin-search-input" id="im-search" type="text" placeholder="Search..." value="${escAttr(searchQuery)}" />
                ${searchQuery ? `<button class="admin-search-clear" id="im-search-clear"><i class="fa-solid fa-xmark"></i></button>` : ''}
              </div>
              <div class="admin-toolbar" style="gap:8px" id="im-actions">
                <span id="im-count" style="font-size:0.82rem;color:var(--a-text-2)"></span>
                <button class="admin-btn-icon${viewMode === 'grid' ? ' active' : ''}" id="im-view-grid" title="Grid view"><i class="fa-solid fa-table-cells"></i></button>
                <button class="admin-btn-icon${viewMode === 'list' ? ' active' : ''}" id="im-view-list" title="List view"><i class="fa-solid fa-list"></i></button>
                <button class="admin-btn admin-btn-primary admin-btn-sm" id="im-upload-btn"><i class="fa-solid fa-upload"></i> Upload</button>
              </div>
            </div>
          </div>
          <!-- Batch actions bar -->
          <div class="admin-im-batch" id="im-batch" style="display:none">
            <span id="im-batch-count">0 selected</span>
            <button class="admin-btn admin-btn-sm" id="im-batch-move"><i class="fa-solid fa-folder-plus"></i> Add to Folder</button>
            <button class="admin-btn admin-btn-sm" id="im-batch-rmfolder"><i class="fa-solid fa-folder-minus"></i> Remove from Folder</button>
            <button class="admin-btn admin-btn-sm" id="im-batch-tag"><i class="fa-solid fa-tags"></i> Tag</button>
            <button class="admin-btn admin-btn-sm" id="im-batch-selectall"><i class="fa-solid fa-check-double"></i> Select All</button>
            <button class="admin-btn admin-btn-sm admin-btn-danger" id="im-batch-del"><i class="fa-solid fa-trash"></i> Delete</button>
          </div>
          <!-- Upload zone -->
          <div class="admin-upload-zone" id="im-zone">
            <i class="fa-solid fa-cloud-arrow-up"></i><p>Drop images here or click to upload</p>
            <p class="upload-hint">JPG, PNG, WebP, GIF · Max 10MB · Auto WebP</p>
            <input type="file" id="im-input" multiple accept="image/*" style="display:none" />
          </div>
          <!-- Grid / list -->
          <div id="im-grid-container" style="margin-top:14px;flex:1;min-height:0"></div>
        </div>
      </main>
    </div>
    <div id="im-modal-container"></div>`

  bindUI()
  renderFolders()
  renderGrid()
}

// ══════════════════════════════════════════════════════════════════════════════
// UI Bindings
// ══════════════════════════════════════════════════════════════════════════════

function bindUI(): void {
  const zone = document.getElementById('im-zone')!
  const fi = document.getElementById('im-input') as HTMLInputElement

  zone.addEventListener('click', () => fi.click())
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over') })
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'))
  zone.addEventListener('drop', e => {
    e.preventDefault(); zone.classList.remove('drag-over')
    if (e.dataTransfer?.files) uploadFiles(e.dataTransfer.files)
  })
  fi.addEventListener('change', () => { if (fi.files) uploadFiles(fi.files); fi.value = '' })

  document.getElementById('im-upload-btn')!.addEventListener('click', () => fi.click())

  // View toggle
  document.getElementById('im-view-grid')!.addEventListener('click', () => {
    viewMode = 'grid'
    document.getElementById('im-view-grid')!.classList.add('active')
    document.getElementById('im-view-list')!.classList.remove('active')
    renderGrid()
  })
  document.getElementById('im-view-list')!.addEventListener('click', () => {
    viewMode = 'list'
    document.getElementById('im-view-list')!.classList.add('active')
    document.getElementById('im-view-grid')!.classList.remove('active')
    renderGrid()
  })

  // Search with debounce
  const searchInput = document.getElementById('im-search') as HTMLInputElement
  searchInput?.addEventListener('input', () => {
    if (searchTimer) clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
      searchQuery = searchInput.value.trim().toLowerCase()
      renderFolders()
      renderGrid()
    }, 200)
  })
  document.getElementById('im-search-clear')?.addEventListener('click', () => {
    searchQuery = ''
    if (searchTimer) clearTimeout(searchTimer)
    renderGrid()
  })

  // Folder search with debounce
  const folderSearch = document.getElementById('im-folder-search') as HTMLInputElement
  folderSearch?.addEventListener('input', () => {
    if (folderSearchTimer) clearTimeout(folderSearchTimer)
    folderSearchTimer = setTimeout(() => {
      folderSearchQuery = folderSearch.value.trim().toLowerCase()
      renderFolders()
    }, 200)
  })

  // Batch actions
  document.getElementById('im-batch-del')!.addEventListener('click', batchDelete)
  document.getElementById('im-batch-move')!.addEventListener('click', batchMove)
  document.getElementById('im-batch-rmfolder')!.addEventListener('click', batchRemoveFolder)
  document.getElementById('im-batch-tag')!.addEventListener('click', batchTag)
  document.getElementById('im-batch-selectall')!.addEventListener('click', selectAll)

  // Folder add (creates at root level)
  document.getElementById('im-folder-add')!.addEventListener('click', () => {
    const name = prompt('New folder name:')
    if (!name?.trim()) return
    addLocalFolder({ id: crypto.randomUUID(), name: name.trim(), parentId: null, createdAt: new Date().toISOString() })
    saveFoldersToAPI(getCachedFolders())
    renderFolders()
    showToast(`Folder "${name.trim()}" created`, 'success')
  })
}

// ══════════════════════════════════════════════════════════════════════════════
// Upload (with WebP compression)
// ══════════════════════════════════════════════════════════════════════════════

async function uploadFiles(files: FileList): Promise<void> {
  const zone = document.getElementById('im-zone')
  if (!zone) return
  zone.classList.add('uploading')

  const fileArray = Array.from(files).filter(f => f.type.startsWith('image/') && f.size <= 10 * 1024 * 1024)
  if (fileArray.length === 0) {
    zone.classList.remove('uploading')
    return
  }

  const recs = await uploadImagesToAPI(fileArray, currentFolder ? [currentFolder] : [])
  zone.classList.remove('uploading')
  if (recs.length > 0) {
    showToast(`Uploaded ${recs.length} image(s)`, 'success')
    renderGrid()
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// Render: Folders
// ══════════════════════════════════════════════════════════════════════════════

function renderFolders(): void {
  const tree = document.getElementById('im-folder-tree')
  if (!tree) return
  const folders = getCachedFolders() || []
  const images = getCachedImages() || []

  const counts = new Map<string, number>()
  for (const img of images) {
    for (const fn of (img.folders || [])) {
      counts.set(fn, (counts.get(fn) || 0) + 1)
    }
  }

  const buildTree = (parentId: string | null, depth: number): string => {
    const children = folders.filter(f => {
      if (folderSearchQuery) return f.name.toLowerCase().includes(folderSearchQuery)
      return (f.parentId || null) === parentId
    })
    if (children.length === 0) return ''
    return children.map(f => {
      const hasChildren = folders.some(c => c.parentId === f.id)
      const isActive = currentFolder === f.name
      return `
        <li class="admin-im-folder-item ${isActive ? 'active' : ''}" data-folder="${escAttr(f.name)}" data-folder-id="${f.id}">
          <span style="padding-left:${depth * 16}px">
            <i class="fa-solid fa-folder${isActive ? '-open' : hasChildren ? '-tree' : ''}"></i>
            <span>${escHtml(f.name)}</span>
            <span class="admin-im-folder-count">${counts.get(f.name) || 0}</span>
          </span>
        </li>
        ${buildTree(f.id, depth + 1)}
      `
    }).join('')
  }

  tree.innerHTML = `
    <li class="admin-im-folder-item ${currentFolder === '' ? 'active' : ''}" data-folder="">
      <span><i class="fa-solid fa-images"></i><span>All Images</span><span class="admin-im-folder-count">${images.length}</span></span>
    </li>
    ${buildTree(null, 0)}`

  // Click to filter
  tree.querySelectorAll('.admin-im-folder-item[data-folder]').forEach(li => {
    li.addEventListener('click', (e) => {
      const target = e.target as HTMLElement
      if (target.closest('button')) return
      currentFolder = (li.getAttribute('data-folder') || '')
      selectedIds.clear()
      renderFolders()
      renderGrid()
    })
    // Right-click context menu
    li.addEventListener('contextmenu', (e) => {
      e.preventDefault()
      const folderId = li.getAttribute('data-folder-id')
      if (!folderId) return
      showFolderContextMenu((e as MouseEvent).clientX, (e as MouseEvent).clientY, folderId)
    })
  })
}

// ── Folder Context Menu ────────────────────────────────────────────────

function showFolderContextMenu(x: number, y: number, folderId: string): void {
  const folders = getCachedFolders() || []
  const folder = folders.find(f => f.id === folderId)
  if (!folder) return

  const items: MenuItem[] = [
    { label: `New sub-folder in "${folder.name}"`, icon: 'fa-folder-plus', action: () => {
      const name = prompt(`New sub-folder under "${folder.name}":`)
      if (!name?.trim()) return
      addLocalFolder({ id: crypto.randomUUID(), name: name.trim(), parentId: folderId, createdAt: new Date().toISOString() })
      saveFoldersToAPI(getCachedFolders())
      renderFolders()
      showToast(`"${name.trim()}" created`, 'success')
    }},
    { label: 'Rename', icon: 'fa-pen-to-square', action: async () => {
      const newName = prompt(`Rename "${folder.name}" to:`, folder.name)
      if (!newName?.trim() || newName.trim() === folder.name) return
      const trimmed = newName.trim()
      const oldName = folder.name
      await renameFolderViaAPI(folderId, { name: trimmed })
      folder.name = trimmed
      if (currentFolder === oldName) currentFolder = trimmed
      // Update image cache — replace old folder name with new
      const images = getCachedImages()
      for (const img of images) {
        const flds = img.folders || []
        const idx = flds.indexOf(oldName)
        if (idx >= 0) { flds[idx] = trimmed; img.folders = [...flds] }
      }
      saveFoldersToAPI(folders)
      renderFolders(); renderGrid()
      showToast(`Renamed to "${trimmed}"`, 'success')
    }},
    { type: 'divider' },
    { label: 'Delete Folder', icon: 'fa-trash', danger: true, action: () => {
      if (!confirm(`Delete "${folder.name}" and its sub-folders? Images will be kept.`)) return
      removeLocalFolder(folderId)
      saveFoldersToAPI(getCachedFolders())
      if (currentFolder === folder.name) currentFolder = ''
      renderFolders(); renderGrid()
      showToast(`"${folder.name}" deleted`, 'success')
    }},
  ]

  ctxMenu.show(x, y, items)
}

// ══════════════════════════════════════════════════════════════════════════════
// Search helper
// ══════════════════════════════════════════════════════════════════════════════

function matchesSearch(img: ImageRecord, q: string): boolean {
  if (!q) return true
  const alt = getLocalized(img.alt || '')
  const desc = getLocalized(img.description || '')
  return (
    img.filename.toLowerCase().includes(q) ||
    alt.toLowerCase().includes(q) ||
    desc.toLowerCase().includes(q) ||
    (img.tags || []).some(t => t.toLowerCase().includes(q)) ||
    (img.folders || []).join(' ').toLowerCase().includes(q)
  )
}

// ══════════════════════════════════════════════════════════════════════════════
// Render: Image Grid / List
// ══════════════════════════════════════════════════════════════════════════════

function renderGrid(): void {
  const container = document.getElementById('im-grid-container')
  if (!container) return
  const allImgs = getCachedImages() || []
  const folderImgs = currentFolder
    ? allImgs.filter(i => (i.folders || []).includes(currentFolder))
    : allImgs
  const imgs = folderImgs.filter(i => matchesSearch(i, searchQuery))

  document.getElementById('im-count')!.textContent = `${imgs.length} images`
  document.getElementById('im-title')!.textContent = currentFolder || 'Image Library'

  const batch = document.getElementById('im-batch')!
  batch.style.display = selectedIds.size > 0 ? 'flex' : 'none'
  document.getElementById('im-batch-count')!.textContent = `${selectedIds.size} selected`

  document.getElementById('im-zone')!.style.display = allImgs.length === 0 ? '' : 'none'

  if (imgs.length === 0) {
    const msg = searchQuery
      ? `No results for "${searchQuery}"${currentFolder ? ` in "${currentFolder}"` : ''}`
      : `No images${currentFolder ? ` in "${currentFolder}"` : ''}`
    container.innerHTML = `<div class="admin-empty-state"><i class="fa-solid fa-magnifying-glass"></i><h3>${msg}</h3><p>${searchQuery ? 'Try a different search term.' : 'Drop files above or click Upload to get started.'}</p></div>`
    return
  }

  if (viewMode === 'list') {
    renderListView(container, imgs)
  } else {
    renderGridView(container, imgs)
  }
}

// ── Grid View ───────────────────────────────────────────────────────────

function renderGridView(container: HTMLElement, imgs: ImageRecord[]): void {
  container.innerHTML = `<div class="admin-image-grid">${imgs.map(img => {
    const folderBadges = (img.folders || []).slice(0, 3).map(fn =>
      `<span class="admin-im-folder-badge" title="${escAttr(fn)}">${escHtml(fn.length > 10 ? fn.slice(0,10)+'…' : fn)}</span>`
    ).join('')
    const moreFolders = (img.folders || []).length > 3 ? `<span class="admin-im-folder-badge">+${(img.folders || []).length - 3}</span>` : ''
    return `
    <div class="admin-image-card ${selectedIds.has(img.id) ? 'selected' : ''}" data-id="${img.id}">
      <div class="admin-image-card-check"><i class="fa-solid fa-circle-check"></i></div>
      <div class="admin-image-card-img-wrap">
        <img src="${img.webpUrl || img.url}" alt="${escAttr(getLocalized(img.alt || '') || img.filename)}" loading="lazy" />
      </div>
      <div class="img-info">
        <div class="img-name" title="${escAttr(img.filename)}">${escHtml(img.filename)}</div>
        ${folderBadges ? `<div class="img-folders">${folderBadges}${moreFolders}</div>` : ''}
        <div class="img-meta">
          <span>${fmtSize(img.webpSize || img.size)}</span>
          <span>${fmtAspect(img)}</span>
        </div>
      </div>
    </div>`
  }).join('')}</div>`

  bindGridEvents(container, imgs)
}

// ── List View (reuses .admin-table styles from Artwork Gallery) ────────

function renderListView(container: HTMLElement, imgs: ImageRecord[]): void {
  const allSelected = imgs.length > 0 && imgs.every(i => selectedIds.has(i.id))
  container.innerHTML = `
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead><tr>
          <th style="width:40px;text-align:center"><div class="admin-table-check ${allSelected ? 'checked' : ''}" id="im-select-all"><i class="fa-solid fa-circle-check"></i></div></th>
          <th>Preview</th>
          <th>Name</th>
          <th>Dimensions</th>
          <th>Size</th>
          <th>Date</th>
          <th>Folders</th>
        </tr></thead>
        <tbody>${imgs.map(img => `
          <tr class="${selectedIds.has(img.id) ? 'selected' : ''}" data-id="${img.id}">
            <td style="text-align:center"><div class="admin-table-check ${selectedIds.has(img.id) ? 'checked' : ''}" data-id="${img.id}"><i class="fa-solid fa-circle-check"></i></div></td>
            <td><img src="${img.webpUrl || img.url}" alt="" class="admin-im-table-thumb" loading="lazy" /></td>
            <td title="${escAttr(img.filename)}">${escHtml(img.filename)}</td>
            <td class="col-mono">${img.width || '?'}×${img.height || '?'}</td>
            <td class="col-mono">${fmtSize(img.webpSize || img.size)}</td>
            <td class="col-mono">${new Date(img.uploadedAt).toLocaleDateString()}</td>
          <td>${(img.folders || []).map(fn => `<span class="admin-im-folder-badge">${escHtml(fn)}</span>`).join(' ')}</td>
          </tr>`).join('')}</tbody>
      </table>
    </div>`

  // Select-all
  document.getElementById('im-select-all')?.addEventListener('click', (e) => {
    e.stopPropagation()
    const allNow = imgs.length > 0 && imgs.every(i => selectedIds.has(i.id))
    if (allNow) { imgs.forEach(i => selectedIds.delete(i.id)) }
    else { imgs.forEach(i => selectedIds.add(i.id)) }
    renderGrid()
  })

  // Row checks
  container.querySelectorAll('.admin-table-check[data-id]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation()
      const id = el.getAttribute('data-id')!
      if (selectedIds.has(id)) selectedIds.delete(id)
      else selectedIds.add(id)
      updateBatchBar()
      renderGrid()
    })
  })

  bindGridEvents(container, imgs)
}

// ── Event Binding ───────────────────────────────────────────────────────

function bindGridEvents(container: HTMLElement, imgs: ImageRecord[]): void {
  // Card / row click
  container.querySelectorAll('.admin-image-card, .admin-table tbody tr').forEach(card => {
    const id = card.getAttribute('data-id')!
    if (!id) return

    card.addEventListener('click', (e) => {
      // Table check div → handled by its own listener
      if ((e.target as HTMLElement).closest('.admin-table-check')) return
      // Grid check overlay → toggle selection
      if ((e.target as HTMLElement).closest('.admin-image-card-check')) {
        toggleSelect(id, card)
        return
      }
      if (selectedIds.size > 0) {
        toggleSelect(id, card)
      } else {
        const img = imgs.find(i => i.id === id)
        if (img) openLightboxAdapter(img, imgs)
      }
    })

    // Double-click → always open lightbox
    card.addEventListener('dblclick', (e) => {
      e.preventDefault()
      const img = imgs.find(i => i.id === id)
      if (img) openLightboxAdapter(img, imgs)
    })

    // Right-click → ONLY context menu, NO selection
    card.addEventListener('contextmenu', (e) => {
      e.preventDefault()
      const me = e as MouseEvent
      showContextMenu(me.clientX, me.clientY, id)
    })
  })

  updateBatchBar()
}

function toggleSelect(id: string, card: Element): void {
  if (selectedIds.has(id)) {
    selectedIds.delete(id)
    card.classList.remove('selected')
  } else {
    selectedIds.add(id)
    card.classList.add('selected')
  }
  updateBatchBar()
}

function updateBatchBar(): void {
  const batch = document.getElementById('im-batch')!
  batch.style.display = selectedIds.size > 0 ? 'flex' : 'none'
  document.getElementById('im-batch-count')!.textContent = `${selectedIds.size} selected`
}

function selectAll(): void {
  const allImgs = getCachedImages()
  const imgs = currentFolder ? allImgs.filter(i => (i.folders || []).includes(currentFolder)) : allImgs
  const container = document.getElementById('im-grid-container')!

  if (selectedIds.size === imgs.length) {
    selectedIds.clear()
    container.querySelectorAll('.selected').forEach(c => c.classList.remove('selected'))
  } else {
    imgs.forEach(i => selectedIds.add(i.id))
    container.querySelectorAll('[data-id]').forEach(c => c.classList.add('selected'))
  }
  updateBatchBar()
  renderGrid()
}

// ══════════════════════════════════════════════════════════════════════════════
// Lightbox Adapter — converts ImageRecord → Artwork for site's lightbox
// ══════════════════════════════════════════════════════════════════════════════

function toArtwork(img: ImageRecord): Artwork {
  return {
    id: img.id,
    url: img.webpUrl || img.url,
    thumbnail: img.webpUrl || img.url,
    title: { en: img.filename, zh: img.filename },
    description: {
      en: getLocalized(img.alt || '') || getLocalized(img.description || '') || '',
      zh: (typeof img.alt !== 'string' ? img.alt?.zh : '') || (typeof img.description !== 'string' ? img.description?.zh : '') || getLocalized(img.alt || '') || '',
    },
    date: img.uploadedAt,
    category: 'illustrations',
    aspectRatio: (img.aspectRatio || (img.width && img.height ? img.width / img.height : 1)),
    featured: false,
    tags: img.tags,
  }
}

function openLightboxAdapter(img: ImageRecord, allImgs: ImageRecord[]): void {
  const artworkList = allImgs.map(toArtwork)
  openLightbox(img.id, artworkList)
}

// ══════════════════════════════════════════════════════════════════════════════
// Context Menu
// ══════════════════════════════════════════════════════════════════════════════

function showContextMenu(x: number, y: number, id: string): void {
  const img = getCachedImages().find(i => i.id === id)
  if (!img) return

  const allImgs = getCachedImages()
  const imgs = currentFolder ? allImgs.filter(i => (i.folders || []).includes(currentFolder)) : allImgs

  const items: MenuItem[] = [
    { label: 'Preview', icon: 'fa-magnifying-glass', action: () => { openLightboxAdapter(img, imgs) } },
    { label: 'Edit Info', icon: 'fa-pen-to-square', action: () => openEditor(id) },
    { label: 'Copy URL', icon: 'fa-copy', action: () => { navigator.clipboard.writeText(img.webpUrl || img.url).then(() => showToast('URL copied', 'success')).catch(() => {}) } },
    { type: 'divider' },
    { label: 'Add to Folder', icon: 'fa-folder-plus', keepOpen: true, action: () => promptMoveFolder([id], x, y) },
    ...((img.folders || []).map(fn => ({
      label: `Remove from "${fn}"`,
      icon: 'fa-folder-minus',
      action: async () => {
        await removeImageFromFolder(id, fn)
        renderFolders(); renderGrid()
        showToast(`Removed from "${fn}"`, 'success')
      },
    })) as MenuItem[]),
    { type: 'divider' },
    { label: 'Download', icon: 'fa-download', action: () => downloadImage(img) },
    { type: 'divider' },
    { label: 'Delete', icon: 'fa-trash', danger: true, action: async () => { if (confirm(`Delete "${img.filename}"?`)) { removeLocalImage(id); deleteImageViaAPI(id); selectedIds.delete(id); renderFolders(); renderGrid(); showToast('Image deleted', 'success') } } },
  ]

  ctxMenu.show(x, y, items)
}

// ══════════════════════════════════════════════════════════════════════════════
// Batch Actions
// ══════════════════════════════════════════════════════════════════════════════

function batchDelete(): void {
  if (selectedIds.size === 0) return
  if (!confirm(`Delete ${selectedIds.size} image(s)?`)) return
  const count = selectedIds.size
  selectedIds.forEach(id => { removeLocalImage(id); deleteImageViaAPI(id) })
  selectedIds.clear()
  renderFolders(); renderGrid()
  showToast(`Deleted ${count} image(s)`, 'success')
}

function batchMove(): void {
  if (selectedIds.size === 0) return
  promptMoveFolder(Array.from(selectedIds))
}

function batchRemoveFolder(): void {
  if (selectedIds.size === 0) return
  const folders = getCachedFolders()
  if (folders.length === 0) { showToast('No folders exist', 'error'); return }
  const menu = createContextMenu()
  const btn = document.getElementById('im-batch-rmfolder')!
  const rect = btn.getBoundingClientRect()
  const count = selectedIds.size
  const items: MenuItem[] = folders.map(o => ({
    label: o.name,
    icon: 'fa-folder-minus',
    action: async () => {
      for (const id of selectedIds) {
        await removeImageFromFolder(id, o.name)
      }
      selectedIds.clear()
      renderFolders(); renderGrid()
      showToast(`Removed ${count} image(s) from "${o.name}"`, 'success')
    },
  }))
  menu.show(rect.left, rect.bottom + 4, items)
}

function promptMoveFolder(ids: string[], anchorX?: number, anchorY?: number): void {
  const folders = getCachedFolders()
  const options = [{ name: 'Root (no folder)', value: '' }, ...folders.map(f => ({ name: f.name, value: f.name }))]
  const menu = createContextMenu()

  // Position: if called from context menu, offset to the right so it appears as a submenu
  let x = anchorX ?? 0
  let y = anchorY ?? 0
  if (anchorX !== undefined) {
    x += 190  // offset right of parent context menu
  } else {
    const btn = document.getElementById('im-batch-move') || document.getElementById('im-grid-container')
    const rect = btn!.getBoundingClientRect()
    x = rect.left
    y = rect.bottom + 4
  }

  const items: MenuItem[] = options.map(o => ({
    label: o.name,
    icon: o.value ? 'fa-folder' : 'fa-house',
    action: () => {
      moveImagesToFolder(ids, o.value)
      selectedIds.clear()
      renderFolders(); renderGrid()
      showToast(`Moved ${ids.length} image(s) to "${o.name}"`, 'success')
    },
  }))

  menu.show(x, y, items)
}

function batchTag(): void {
  const tag = prompt('Add tag to selected images:')
  if (!tag?.trim()) return
  const ids = Array.from(selectedIds)
  for (const id of ids) {
    const img = getCachedImages().find(i => i.id === id)
    if (!img) continue
    const tags = img.tags || []
    if (!tags.includes(tag.trim())) {
      tags.push(tag.trim())
      updateLocalImage(id, { tags })
      updateImageViaAPI(id, { tags })
    }
  }
  showToast(`Tagged ${ids.length} image(s) with "#${tag.trim()}"`, 'success')
  renderGrid()
}

// ══════════════════════════════════════════════════════════════════════════════
// Image Info Modal (Artwork Gallery–style overlay)
// ══════════════════════════════════════════════════════════════════════════════

function openEditor(id: string): void {
  const img = getCachedImages().find(i => i.id === id)
  if (!img) return

  const mc = document.getElementById('im-modal-container')!
  const folders = getCachedFolders()
  const dateVal = img.uploadedAt ? new Date(img.uploadedAt).toISOString().slice(0, 16) : ''
  const lang = getLang()

  const ar = img.aspectRatio || (img.width && img.height ? img.width / img.height : 0)
  const arText = ar ? ar.toFixed(2) : '?'

  // Resolve bilingual fields (backward-compat: plain string → EN only)
  const altEn = typeof img.alt === 'string' ? img.alt : (img.alt?.en ?? '')
  const altZh = typeof img.alt === 'string' ? '' : (img.alt?.zh ?? '')
  const descEn = typeof img.description === 'string' ? img.description : (img.description?.en ?? '')
  const descZh = typeof img.description === 'string' ? '' : (img.description?.zh ?? '')

  mc.innerHTML = `
    <div class="admin-modal-overlay" id="im-modal-overlay">
      <div class="admin-modal admin-modal-wide">
        <div class="admin-modal-header">
          <h3><i class="fa-solid fa-pen-to-square"></i> ${lang==='zh'?'编辑图片':'Edit Image'}</h3>
          <button class="admin-modal-close" id="im-modal-close"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="admin-modal-body">
          <div style="display:flex;gap:16px;align-items:flex-start">
            <div style="flex-shrink:0;text-align:center">
              <img src="${img.webpUrl || img.url}" alt="" id="im-edit-preview"
                   style="width:160px;height:160px;object-fit:cover;border-radius:var(--a-radius);cursor:pointer"
                   title="${lang==='zh'?'点击预览':'Click to preview'}" />
              <div style="font-size:0.72rem;color:var(--a-text-2);margin-top:6px;font-family:var(--font-mono, monospace)">
                ${img.width || '?'}×${img.height || '?'} · ${arText}:1 · ${fmtSize(img.webpSize || img.size)}
              </div>
            </div>
            <div style="flex:1;display:flex;flex-direction:column;gap:10px">
              <div class="admin-input-group">
                <label>${lang==='zh'?'文件名':'Filename'}</label>
                <input class="admin-input" id="im-edit-name" value="${escAttr(img.filename)}" />
              </div>
              <!-- Language tabs -->
              <div style="display:flex;gap:4px;margin-bottom:2px">
                <button class="admin-btn admin-btn-sm admin-btn-secondary im-lang-tab active" data-lang="en">EN</button>
                <button class="admin-btn admin-btn-sm admin-btn-secondary im-lang-tab" data-lang="zh">中文</button>
              </div>
              <div class="im-lang-panel" data-lang="en">
                <div class="admin-input-group">
                  <label>Alt / Caption (EN)</label>
                  <input class="admin-input" id="im-edit-alt-en" value="${escAttr(altEn)}" placeholder="Descriptive alt text..." />
                </div>
                <div class="admin-input-group">
                  <label>Description (EN)</label>
                  <textarea class="admin-input" id="im-edit-desc-en" rows="2" placeholder="Additional notes...">${escHtml(descEn)}</textarea>
                </div>
              </div>
              <div class="im-lang-panel" data-lang="zh" style="display:none">
                <div class="admin-input-group">
                  <label>Alt / 说明 (中文)</label>
                  <input class="admin-input" id="im-edit-alt-zh" value="${escAttr(altZh)}" placeholder="图片替代文本..." />
                </div>
                <div class="admin-input-group">
                  <label>描述 (中文)</label>
                  <textarea class="admin-input" id="im-edit-desc-zh" rows="2" placeholder="附加备注...">${escHtml(descZh)}</textarea>
                </div>
              </div>
            </div>
          </div>
          <div class="admin-input-group">
            <label>Tags (${lang==='zh'?'逗号分隔':'comma-separated'})</label>
            <input class="admin-input" id="im-edit-tags" value="${escAttr((img.tags || []).join(', '))}" placeholder="tag1, tag2, ..." />
          </div>
          <div class="admin-modal-grid">
            <div class="admin-input-group">
              <label>${lang==='zh'?'文件夹':'Folder'}</label>
              <select class="admin-input" id="im-edit-folder">
                <option value="">${lang==='zh'?'根目录':'Root'}</option>
                ${folders.map(f => `<option value="${escAttr(f.name)}" ${(img.folders || []).includes(f.name) ? 'selected' : ''}>${escHtml(f.name)}</option>`).join('')}
              </select>
            </div>
            <div class="admin-input-group">
              <label>${lang==='zh'?'上传日期':'Upload Date'}</label>
              <input type="datetime-local" class="admin-input" id="im-edit-date" value="${escAttr(dateVal)}" />
            </div>
            <div class="admin-input-group">
              <label>ID</label>
              <input class="admin-input" value="${img.id}" readonly style="opacity:0.55" />
            </div>
            <div class="admin-input-group">
              <label>${lang==='zh'?'原始大小':'Original Size'}</label>
              <input class="admin-input" value="${fmtSize(img.size)} (WebP: ${fmtSize(img.webpSize || img.size)})" readonly style="opacity:0.55" />
            </div>
          </div>
        </div>
        <div class="admin-modal-actions">
          <button class="admin-btn admin-btn-secondary" id="im-modal-cancel">${lang==='zh'?'取消':'Cancel'}</button>
          <button class="admin-btn admin-btn-primary" id="im-modal-save"><i class="fa-solid fa-floppy-disk"></i> ${lang==='zh'?'保存':'Save'}</button>
        </div>
      </div>
    </div>`

  // ── Language tab switching ──
  mc.querySelectorAll('.im-lang-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      const l = btn.getAttribute('data-lang')!
      mc.querySelectorAll('.im-lang-tab').forEach(b => b.classList.remove('active'))
      btn.classList.add('active')
      mc.querySelectorAll<HTMLElement>('.im-lang-panel').forEach(p => {
        p.style.display = p.getAttribute('data-lang') === l ? '' : 'none'
      })
    })
  })

  // ── Lightbox on preview click ──
  document.getElementById('im-edit-preview')?.addEventListener('click', () => {
    openLightboxAdapter(img, [img])
  })

  const close = () => { mc.innerHTML = '' }
  document.getElementById('im-modal-close')?.addEventListener('click', close)
  document.getElementById('im-modal-cancel')?.addEventListener('click', close)
  document.getElementById('im-modal-overlay')?.addEventListener('click', e => { if (e.target === e.currentTarget) close() })

  document.getElementById('im-modal-save')?.addEventListener('click', () => {
    const name = (document.getElementById('im-edit-name') as HTMLInputElement).value.trim()
    const altEn = (document.getElementById('im-edit-alt-en') as HTMLInputElement).value.trim()
    const altZh = (document.getElementById('im-edit-alt-zh') as HTMLInputElement).value.trim()
    const descEn = (document.getElementById('im-edit-desc-en') as HTMLTextAreaElement).value.trim()
    const descZh = (document.getElementById('im-edit-desc-zh') as HTMLTextAreaElement).value.trim()
    const tagsRaw = (document.getElementById('im-edit-tags') as HTMLInputElement).value
    const folder = (document.getElementById('im-edit-folder') as HTMLSelectElement).value
    const dateVal = (document.getElementById('im-edit-date') as HTMLInputElement).value
    const tags = tagsRaw.split(',').map(t => t.trim()).filter(Boolean)

    const alt: LocalizedString | undefined = (altEn || altZh) ? { en: altEn, zh: altZh } : undefined
    const desc: LocalizedString | undefined = (descEn || descZh) ? { en: descEn, zh: descZh } : undefined

    updateLocalImage(id, {
      filename: name || undefined,
      alt,
      description: desc,
      tags: tags.length ? tags : undefined,
      folders: folder ? [folder] : [],
      uploadedAt: dateVal ? new Date(dateVal).toISOString() : undefined,
    })
    updateImageViaAPI(id, {
      filename: name || undefined,
      alt,
      description: desc,
      tags: tags.length ? tags : undefined,
      folders: folder ? [folder] : [],
      uploadedAt: dateVal ? new Date(dateVal).toISOString() : undefined,
    })
    close()
    renderFolders(); renderGrid()
    showToast(lang === 'zh' ? '图片信息已更新' : 'Image info updated', 'success')
  })
}

// ── Removed: closeEditor, saveEditor (replaced by modal) ────────────────

// ══════════════════════════════════════════════════════════════════════════════
// Helpers
// ══════════════════════════════════════════════════════════════════════════════

function downloadImage(img: ImageRecord): void {
  const a = document.createElement('a')
  a.href = img.webpUrl || img.url
  a.download = img.filename
  a.click()
}

function fmtAspect(img: ImageRecord): string {
  const ar = img.aspectRatio || (img.width && img.height ? img.width / img.height : 0)
  return ar ? ar.toFixed(2) + ':1' : '?:1'
}

function fmtSize(b: number): string {
  if (b === 0) return '0 B'
  const k = 1024, s = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(b) / Math.log(k))
  return parseFloat((b / Math.pow(k, i)).toFixed(1)) + ' ' + s[i]
}

function escHtml(s: string): string {
  const d = document.createElement('div')
  d.textContent = s
  return d.innerHTML
}

function escAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

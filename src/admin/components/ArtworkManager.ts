/**
 * ArtworkManager — CRUD for artwork/portfolio images (modal-based editing)
 */
import { artworks as builtInArtworks } from '../../data/artworks.ts'
import type { Artwork } from '../../data/artworks.ts'
import { getAdminArtworks, saveAdminArtworks, downloadAsJSON } from '../data/bridge.ts'
import { showToast } from './Toast.ts'
import { getLang } from '../../data/i18n.ts'
import { getLocalImages, getLocalFolders } from '../utils/api.ts'
import { openLightbox } from '../../components/Lightbox.ts'

const CATEGORIES: Artwork['category'][] = ['illustrations', '3d', 'videos']

export async function renderArtworkManager(container: HTMLElement): Promise<void> {
  const artworks = getAdminArtworks().length > 0 ? getAdminArtworks() : builtInArtworks

  container.innerHTML = `
    <div class="admin-card">
      <div class="admin-card-header">
        <h3><i class="fa-solid fa-paintbrush"></i> Artwork Gallery</h3>
        <div class="admin-toolbar">
          <span style="font-size:0.82rem;color:var(--a-text-2)">${artworks.length} artworks</span>
          <button class="admin-btn admin-btn-secondary admin-btn-sm" id="aw-export-btn">
            <i class="fa-solid fa-download"></i> Export
          </button>
          <button class="admin-btn admin-btn-primary admin-btn-sm" id="aw-new-btn">
            <i class="fa-solid fa-plus"></i> New
          </button>
        </div>
      </div>
      <div class="admin-table-wrap" id="aw-table-container"></div>
    </div>
    <div id="aw-modal-container"></div>
  `

  const tableContainer = document.getElementById('aw-table-container')!

  function refreshTable(): void {
    const data = getAdminArtworks().length > 0 ? getAdminArtworks() : builtInArtworks
    if (data.length === 0) {
      tableContainer.innerHTML = `
        <div class="admin-empty-state">
          <i class="fa-solid fa-palette"></i>
          <h3>No artworks yet</h3>
          <p>Add your first artwork to populate the portfolio gallery.</p>
          <button class="admin-btn admin-btn-primary" id="aw-empty-new-btn">
            <i class="fa-solid fa-plus"></i> Create First Artwork
          </button>
        </div>`
      document.getElementById('aw-empty-new-btn')?.addEventListener('click', () => openModal())
      return
    }
    tableContainer.innerHTML = `
      <table class="admin-table">
        <thead><tr><th></th><th>ID</th><th>Title</th><th>Category</th><th>Date</th><th>Featured</th><th></th></tr></thead>
        <tbody>
          ${data.map(a => `
            <tr>
              <td style="width:44px"><img src="${a.thumbnail}" style="width:36px;height:36px;object-fit:cover;border-radius:6px" onerror="this.style.display='none'" /></td>
              <td><code style="font-size:0.7rem">${a.id}</code></td>
              <td>${esc(typeof a.title === 'string' ? a.title : a.title.en)}</td>
              <td><span style="text-transform:uppercase;font-size:0.68rem;color:var(--a-accent);font-weight:600">${a.category}</span></td>
              <td class="col-mono">${a.date}</td>
              <td>${a.featured ? '<i class="fa-solid fa-star" style="color:var(--a-warning)"></i>' : '<i class="fa-regular fa-star" style="color:var(--a-text-3)"></i>'}</td>
              <td>
                <button class="admin-btn admin-btn-secondary admin-btn-xs aw-edit-btn" data-id="${a.id}"><i class="fa-solid fa-pen"></i></button>
                <button class="admin-btn admin-btn-danger admin-btn-xs aw-del-btn" data-id="${a.id}"><i class="fa-solid fa-trash"></i></button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `
    bindTableButtons()
  }

  function bindTableButtons(): void {
    document.querySelectorAll('.aw-edit-btn').forEach(btn =>
      btn.addEventListener('click', () => openModal(btn.getAttribute('data-id')!)))
    document.querySelectorAll('.aw-del-btn').forEach(btn =>
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id')!
        if (!confirm(`Delete artwork "${id}"?`)) return
        const data = getAdminArtworks().length > 0 ? getAdminArtworks() : builtInArtworks
        await saveAdminArtworks(data.filter(a => a.id !== id))
        showToast('Artwork deleted', 'success')
        refreshTable()
      }))
  }

  function openModal(editId?: string): void {
    const mc = document.getElementById('aw-modal-container')!
    const existing = editId
      ? (getAdminArtworks().length > 0 ? getAdminArtworks() : builtInArtworks).find(a => a.id === editId)
      : null
    const d = existing || {
      id: `aw-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${String(Date.now()%1000).padStart(3,'0')}`,
      url: '', thumbnail: '', title: { en: '', zh: '' }, description: { en: '', zh: '' },
      date: new Date().toISOString().slice(0,10), category: 'illustrations' as Artwork['category'],
      aspectRatio: 1, featured: false,
    }
    const tEn = typeof d.title === 'string' ? d.title : (d.title?.en ?? '')
    const tZh = typeof d.title === 'string' ? d.title : (d.title?.zh ?? '')
    const dEn = typeof d.description === 'string' ? d.description : (d.description?.en ?? '')
    const dZh = typeof d.description === 'string' ? d.description : (d.description?.zh ?? '')
    const lang = getLang()

    const urls: string[] = Array.isArray(d.externalUrl) ? d.externalUrl : (d.externalUrl ? [d.externalUrl] : [])

    mc.innerHTML = `
      <div class="admin-modal-overlay" id="aw-modal-overlay">
        <div class="admin-modal admin-modal-wide" style="max-width:960px">
          <div class="admin-modal-header">
            <h3>${existing ? (lang==='zh'?'编辑作品':'Edit Artwork') : (lang==='zh'?'新建作品':'New Artwork')}</h3>
            <button class="admin-modal-close" id="aw-modal-close"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <div class="admin-modal-body" style="display:flex;gap:20px">
            <!-- Left: form -->
            <div style="flex:1;min-width:0">
            <!-- Language tabs -->
            <div style="display:flex;gap:4px;margin-bottom:8px">
              <button class="admin-btn admin-btn-sm admin-btn-secondary aw-lang-tab active" data-lang="en">EN</button>
              <button class="admin-btn admin-btn-sm admin-btn-secondary aw-lang-tab" data-lang="zh">中文</button>
            </div>
            <!-- EN panel -->
            <div class="aw-lang-panel" data-lang="en">
              <div class="admin-modal-grid">
                <div class="admin-input-group">
                  <label>Title (EN)</label><input class="admin-input" id="aw-tEn" value="${esc(tEn)}" />
                </div>
                <div class="admin-input-group">
                  <label>Image URL</label>
                  <div style="display:flex;gap:6px">
                    <input class="admin-input" id="aw-url" value="${d.url}" style="flex:1" />
                    <button class="admin-btn admin-btn-sm admin-btn-secondary" id="aw-pick-img" type="button" title="${lang==='zh'?'从图库选择':'Pick from Library'}"><i class="fa-solid fa-images"></i></button>
                  </div>
                </div>
                <!-- Image Library picker modal (rendered dynamically) -->
                <div id="aw-picker-container"></div>
              </div>
              <div class="admin-input-group">
                <label>Description (EN)</label><textarea class="admin-input" id="aw-dEn" rows="2">${esc(dEn)}</textarea>
              </div>
            </div>
            <!-- ZH panel -->
            <div class="aw-lang-panel" data-lang="zh" style="display:none">
              <div class="admin-modal-grid">
                <div class="admin-input-group">
                  <label>标题 (中文)</label><input class="admin-input" id="aw-tZh" value="${esc(tZh)}" />
                </div>
                <div class="admin-input-group">
                  <label>图片 URL</label><input class="admin-input" id="aw-url-zh" value="${d.url}" readonly style="opacity:0.55" />
                </div>
              </div>
              <div class="admin-input-group">
                <label>描述 (中文)</label><textarea class="admin-input" id="aw-dZh" rows="2">${esc(dZh)}</textarea>
              </div>
            </div>
            <!-- Shared fields -->
            <div class="admin-modal-grid">
              <div class="admin-input-group">
                <label>ID</label><input class="admin-input" id="aw-id" value="${d.id}" />
              </div>
              <div class="admin-input-group">
                <label>${lang==='zh'?'分类':'Category'}</label>
                <select class="admin-input" id="aw-cat">${CATEGORIES.map(c => `<option ${d.category===c?'selected':''}>${c}</option>`).join('')}</select>
              </div>
              <div class="admin-input-group">
                <label>Thumbnail URL</label><input class="admin-input" id="aw-thumb" value="${d.thumbnail}" />
              </div>
              <div class="admin-input-group">
                <label>Date</label><input type="date" class="admin-input" id="aw-date" value="${d.date}" />
              </div>
              <div class="admin-input-group">
                <label>Aspect Ratio</label><input type="number" step="0.01" class="admin-input" id="aw-ratio" value="${d.aspectRatio}" />
              </div>
            </div>
            <!-- External URLs with +/− -->
            <div class="admin-input-group" style="margin-top:4px">
              <label style="display:flex;align-items:center;justify-content:space-between">
                <span>External URLs</span>
                <button class="admin-btn admin-btn-xs admin-btn-secondary" id="aw-ext-add" type="button"><i class="fa-solid fa-plus"></i></button>
              </label>
              <div id="aw-ext-list" style="display:flex;flex-direction:column;gap:6px">
                ${urls.map((u) => `
                  <div class="aw-ext-row" style="display:flex;gap:6px">
                    <input class="admin-input aw-ext-input" value="${esc(u)}" placeholder="https://..." style="flex:1" />
                    <button class="admin-btn admin-btn-danger admin-btn-xs aw-ext-remove" type="button" title="${lang==='zh'?'移除':'Remove'}"><i class="fa-solid fa-minus"></i></button>
                  </div>`).join('')}
                ${urls.length === 0 ? `<div class="aw-ext-row" style="display:flex;gap:6px"><input class="admin-input aw-ext-input" value="" placeholder="https://..." style="flex:1" /><button class="admin-btn admin-btn-danger admin-btn-xs aw-ext-remove" type="button"><i class="fa-solid fa-minus"></i></button></div>` : ''}
              </div>
            </div>
            <div class="admin-checkbox" style="margin-top:12px;cursor:pointer" id="aw-feat-wrap">
              <div class="admin-table-check${d.featured ? ' checked' : ''}" id="aw-feat"><i class="fa-solid fa-circle-check"></i></div>
              <label style="cursor:pointer">${lang==='zh'?'在首页轮播展示':'Featured in Carousel'}</label>
            </div>
            </div>
            <!-- Right: preview -->
            <div style="flex:0 0 260px;display:flex;flex-direction:column;gap:12px">
              <div style="font-size:0.72rem;font-weight:700;color:var(--a-text-3);text-transform:uppercase;letter-spacing:0.06em">Preview</div>
              <div id="aw-preview" style="flex:1;border-radius:var(--a-radius);overflow:hidden;background:var(--a-glass);min-height:200px;display:flex;align-items:center;justify-content:center;cursor:${d.url?'pointer':'default'}">
                ${d.url ? `<img src="${d.url}" style="max-width:100%;max-height:100%;object-fit:contain" onerror="this.parentElement.innerHTML='<span style=color:var(--a-text-3);font-size:0.8rem>Image not found</span>'" title="Click to open lightbox" />` : '<span style="color:var(--a-text-3);font-size:0.8rem">Enter image URL to preview</span>'}
              </div>
            </div>
          </div>
          <div class="admin-modal-actions">
            <button class="admin-btn admin-btn-secondary" id="aw-modal-cancel">${lang==='zh'?'取消':'Cancel'}</button>
            <button class="admin-btn admin-btn-primary" id="aw-modal-save"><i class="fa-solid fa-floppy-disk"></i> ${lang==='zh'?'保存':'Save'}</button>
          </div>
        </div>
      </div>
    `

    // ── Language tab switching ──
    mc.querySelectorAll('.aw-lang-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        const l = btn.getAttribute('data-lang')!
        mc.querySelectorAll('.aw-lang-tab').forEach(b => b.classList.remove('active'))
        btn.classList.add('active')
        mc.querySelectorAll<HTMLElement>('.aw-lang-panel').forEach(p => {
          p.style.display = p.getAttribute('data-lang') === l ? '' : 'none'
        })
      })
    })

    // ── Featured checkbox toggle ──
    document.getElementById('aw-feat-wrap')?.addEventListener('click', () => {
      document.getElementById('aw-feat')!.classList.toggle('checked')
    })

    // ── Image Library picker (Finder-style modal) ──
    document.getElementById('aw-pick-img')?.addEventListener('click', () => {
      openLibraryPicker(
        (url) => {
          (document.getElementById('aw-url') as HTMLInputElement).value = url
          ;(document.getElementById('aw-thumb') as HTMLInputElement).value = url
        }
      )
    })
    document.getElementById('aw-ext-add')?.addEventListener('click', () => {
      const list = document.getElementById('aw-ext-list')!
      const row = document.createElement('div')
      row.className = 'aw-ext-row'
      row.style.display = 'flex'; row.style.gap = '6px'
      row.innerHTML = `<input class="admin-input aw-ext-input" value="" placeholder="https://..." style="flex:1" /><button class="admin-btn admin-btn-danger admin-btn-xs aw-ext-remove" type="button"><i class="fa-solid fa-minus"></i></button>`
      row.querySelector('.aw-ext-remove')!.addEventListener('click', () => row.remove())
      list.appendChild(row)
    })
    mc.querySelectorAll('.aw-ext-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        const row = btn.closest('.aw-ext-row') as HTMLElement
        const list = document.getElementById('aw-ext-list')!
        // Don't remove the last row — just clear it
        if (list.querySelectorAll('.aw-ext-row').length <= 1) {
          (row.querySelector('.aw-ext-input') as HTMLInputElement).value = ''
        } else {
          row.remove()
        }
      })
    })

    // ── Live preview update on URL change ──
    const urlInput = document.getElementById('aw-url') as HTMLInputElement
    const previewEl = document.getElementById('aw-preview')!
    urlInput?.addEventListener('input', () => {
      const v = urlInput.value.trim()
      previewEl.innerHTML = v
        ? `<img src="${v}" style="max-width:100%;max-height:100%;object-fit:contain" onerror="this.parentElement.innerHTML='<span style=color:var(--a-text-3);font-size:0.8rem>Image not found</span>'" />`
        : '<span style="color:var(--a-text-3);font-size:0.8rem">Enter image URL to preview</span>'
      previewEl.style.cursor = v ? 'pointer' : 'default'
    })

    // ── Click preview to open lightbox ──
    previewEl.addEventListener('click', () => {
      const currentUrl = (document.getElementById('aw-url') as HTMLInputElement).value.trim()
      if (!currentUrl) return
      const all = getAdminArtworks().length > 0 ? getAdminArtworks() : builtInArtworks
      // Build a temporary artwork for the preview + the full list for navigation
      const previewArtwork: Artwork = {
        id: (document.getElementById('aw-id') as HTMLInputElement).value,
        url: currentUrl,
        thumbnail: currentUrl,
        title: { en: (document.getElementById('aw-tEn') as HTMLInputElement).value, zh: (document.getElementById('aw-tZh') as HTMLInputElement).value },
        description: { en: '', zh: '' },
        date: (document.getElementById('aw-date') as HTMLInputElement).value,
        category: (document.getElementById('aw-cat') as HTMLSelectElement).value as Artwork['category'],
        aspectRatio: parseFloat((document.getElementById('aw-ratio') as HTMLInputElement).value) || 1,
        featured: false,
      }
      const list = all.some(a => a.id === previewArtwork.id) ? all : [previewArtwork, ...all]
      openLightbox(previewArtwork.id, list)
    })

    const close = () => { mc.innerHTML = '' }
    document.getElementById('aw-modal-close')?.addEventListener('click', close)
    document.getElementById('aw-modal-cancel')?.addEventListener('click', close)
    document.getElementById('aw-modal-overlay')?.addEventListener('click', e => { if (e.target === e.currentTarget) close() })

    document.getElementById('aw-modal-save')?.addEventListener('click', async () => {
      const extInputs = document.querySelectorAll<HTMLInputElement>('.aw-ext-input')
      const extUrls = Array.from(extInputs).map(i => i.value.trim()).filter(Boolean)
      const updated: Artwork = {
        id: (document.getElementById('aw-id') as HTMLInputElement).value,
        url: (document.getElementById('aw-url') as HTMLInputElement).value,
        thumbnail: (document.getElementById('aw-thumb') as HTMLInputElement).value,
        title: { en: (document.getElementById('aw-tEn') as HTMLInputElement).value, zh: (document.getElementById('aw-tZh') as HTMLInputElement).value },
        description: { en: (document.getElementById('aw-dEn') as HTMLTextAreaElement).value, zh: (document.getElementById('aw-dZh') as HTMLTextAreaElement).value },
        date: (document.getElementById('aw-date') as HTMLInputElement).value,
        category: (document.getElementById('aw-cat') as HTMLSelectElement).value as Artwork['category'],
        aspectRatio: parseFloat((document.getElementById('aw-ratio') as HTMLInputElement).value) || 1,
        featured: document.getElementById('aw-feat')!.classList.contains('checked'),
        externalUrl: extUrls.length > 1 ? extUrls : extUrls[0] || undefined,
      }
      const all = getAdminArtworks().length > 0 ? getAdminArtworks() : [...builtInArtworks]
      const idx = all.findIndex(a => a.id === updated.id)
      if (idx >= 0) all[idx] = updated; else all.unshift(updated)
      await saveAdminArtworks(all)
      showToast(`Artwork "${updated.id}" saved`, 'success')
      close(); refreshTable()
    })
  }

  document.getElementById('aw-export-btn')?.addEventListener('click', () => {
    downloadAsJSON(getAdminArtworks().length > 0 ? getAdminArtworks() : builtInArtworks, 'artworks-export.json')
    showToast('Exported artworks.json', 'success')
  })
  document.getElementById('aw-new-btn')?.addEventListener('click', () => openModal())
  refreshTable()
}

function openLibraryPicker(onSelect: (url: string) => void): void {
  const pc = document.getElementById('aw-picker-container')!
  const images = getLocalImages()
  const folders = getLocalFolders()
  const lang = getLang()
  let pickerFolder = ''
  let pickerView: 'grid' | 'list' = 'grid'
  let pickerSearch = ''
  let pickerSearchTimer: ReturnType<typeof setTimeout>

  const fmtSize = (b: number): string => {
    if (b === 0) return '0 B'; const k = 1024, s = ['B','KB','MB','GB']
    const i = Math.floor(Math.log(b) / Math.log(k)); return parseFloat((b / Math.pow(k, i)).toFixed(1)) + ' ' + s[i]
  }

  const renderPickerImages = () => {
    const folderImgs = pickerFolder ? images.filter(i => (i.folders || []).includes(pickerFolder)) : images
    const q = pickerSearch
    const filtered = q ? folderImgs.filter(i =>
      i.filename.toLowerCase().includes(q) ||
      (i.tags || []).some(t => t.toLowerCase().includes(q))
    ) : folderImgs

    const grid = document.getElementById('aw-picker-grid')
    if (!grid) return

    if (filtered.length === 0) {
      grid.innerHTML = `<div style="padding:24px;text-align:center;color:var(--a-text-3);font-size:0.84rem">${lang==='zh'?'无匹配图片':'No matching images'}</div>`
      return
    }

    if (pickerView === 'list') {
      grid.className = ''
      grid.innerHTML = `
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead><tr><th>Preview</th><th>Name</th><th>Size</th><th>Date</th></tr></thead>
            <tbody>${filtered.map(img => `
              <tr class="aw-picker-row" data-url="${esc(img.webpUrl || img.url)}" data-thumb="${esc(img.webpUrl || img.url)}" style="cursor:pointer">
                <td><img src="${img.webpUrl || img.url}" alt="" class="admin-im-table-thumb" loading="lazy" /></td>
                <td>${esc(img.filename)}</td>
                <td class="col-mono">${fmtSize(img.webpSize || img.size)}</td>
                <td class="col-mono">${new Date(img.uploadedAt).toLocaleDateString()}</td>
              </tr>`).join('')}</tbody>
          </table>
        </div>`
    } else {
      grid.className = 'admin-image-grid'
      grid.innerHTML = filtered.map(img => `
        <div class="admin-image-card aw-picker-card" data-url="${esc(img.webpUrl || img.url)}" title="${esc(img.filename)}" style="cursor:pointer">
          <img src="${img.webpUrl || img.url}" alt="" loading="lazy" />
          <div class="img-info"><div class="img-name">${esc(img.filename)}</div></div>
        </div>`).join('')
    }

    grid.querySelectorAll('[data-url]').forEach(el => {
      el.addEventListener('click', () => {
        onSelect(el.getAttribute('data-url')!)
        pc.innerHTML = ''
      })
    })
  }

  const renderPickerFolders = () => {
    const tree = document.getElementById('aw-picker-folders')
    if (!tree) return
    tree.innerHTML = `
      <div class="admin-im-folder-item ${pickerFolder === '' ? 'active' : ''}" data-folder="" style="cursor:pointer">
        <i class="fa-solid fa-folder-open"></i><span>${lang==='zh'?'全部':'All'}</span><span class="admin-im-folder-count">${images.length}</span>
      </div>
      ${folders.map(f => `
        <div class="admin-im-folder-item ${pickerFolder === f.name ? 'active' : ''}" data-folder="${esc(f.name)}" style="cursor:pointer">
          <i class="fa-solid fa-folder"></i><span>${esc(f.name)}</span><span class="admin-im-folder-count">${images.filter(i => (i.folders || []).includes(f.name)).length}</span>
        </div>`).join('')}`
    tree.querySelectorAll('.admin-im-folder-item').forEach(item => {
      item.addEventListener('click', () => {
        pickerFolder = item.getAttribute('data-folder') || ''
        tree.querySelectorAll('.admin-im-folder-item').forEach(i => i.classList.remove('active'))
        item.classList.add('active')
        renderPickerImages()
      })
    })
  }

  pc.innerHTML = `
    <div class="admin-modal-overlay" id="aw-picker-overlay">
      <div class="admin-modal" style="max-width:820px;width:95%">
        <div class="admin-modal-header">
          <h3><i class="fa-solid fa-images"></i> ${lang==='zh'?'从图库选择':'Pick from Library'}</h3>
          <button class="admin-modal-close" id="aw-picker-close-modal"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="admin-modal-body" style="display:flex;flex-direction:row;gap:16px">
          <!-- Left: Folders -->
          <div style="width:155px;flex-shrink:0;display:flex;flex-direction:column;gap:4px">
            <div class="admin-search-wrap" style="width:100%;margin-bottom:4px">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input class="admin-search-input" id="aw-picker-folder-search" type="text" placeholder="${lang==='zh'?'筛选文件夹...':'Filter folders...'}" style="width:100%" />
            </div>
            <div id="aw-picker-folders" style="display:flex;flex-direction:column;gap:2px;overflow-y:auto;max-height:320px"></div>
          </div>
          <!-- Right: Image search + grid/list + images -->
          <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:10px">
            <div style="display:flex;align-items:center;gap:10px">
              <div class="admin-search-wrap" style="flex:1">
                <i class="fa-solid fa-magnifying-glass"></i>
                <input class="admin-search-input" id="aw-picker-search" type="text" placeholder="${lang==='zh'?'搜索图片...':'Search images...'}" style="width:100%" />
              </div>
              <button class="admin-btn-icon" id="aw-picker-grid-btn" title="Grid"><i class="fa-solid fa-table-cells"></i></button>
              <button class="admin-btn-icon" id="aw-picker-list-btn" title="List"><i class="fa-solid fa-list"></i></button>
            </div>
            <div id="aw-picker-grid" class="admin-image-grid" style="min-height:200px;max-height:340px;overflow-y:auto"></div>
          </div>
        </div>
      </div>
    </div>`

  renderPickerFolders()
  renderPickerImages()

  // Set initial active states
  if (pickerView === 'grid') document.getElementById('aw-picker-grid-btn')?.classList.add('active')
  else document.getElementById('aw-picker-list-btn')?.classList.add('active')

  const closePicker = () => { pc.innerHTML = '' }
  document.getElementById('aw-picker-close-modal')?.addEventListener('click', closePicker)
  document.getElementById('aw-picker-overlay')?.addEventListener('click', e => { if (e.target === e.currentTarget) closePicker() })

  // Image search
  document.getElementById('aw-picker-search')?.addEventListener('input', (e) => {
    clearTimeout(pickerSearchTimer)
    pickerSearchTimer = setTimeout(() => {
      pickerSearch = (e.target as HTMLInputElement).value.trim().toLowerCase()
      renderPickerImages()
    }, 200)
  })

  // Folder search
  document.getElementById('aw-picker-folder-search')?.addEventListener('input', (e) => {
    const q = (e.target as HTMLInputElement).value.trim().toLowerCase()
    const tree = document.getElementById('aw-picker-folders')!
    tree.querySelectorAll('.admin-im-folder-item').forEach(item => {
      const name = (item.querySelector('span:first-of-type') as HTMLElement)?.textContent?.toLowerCase() || ''
      ;(item as HTMLElement).style.display = !q || name.includes(q) ? '' : 'none'
    })
  })

  // Grid/list toggle
  document.getElementById('aw-picker-grid-btn')?.addEventListener('click', () => {
    pickerView = 'grid'
    document.getElementById('aw-picker-grid-btn')!.classList.add('active')
    document.getElementById('aw-picker-list-btn')!.classList.remove('active')
    renderPickerImages()
  })
  document.getElementById('aw-picker-list-btn')?.addEventListener('click', () => {
    pickerView = 'list'
    document.getElementById('aw-picker-list-btn')!.classList.add('active')
    document.getElementById('aw-picker-grid-btn')!.classList.remove('active')
    renderPickerImages()
  })
}

function esc(s: string): string {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
}

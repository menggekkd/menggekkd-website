/**
 * ArtworkManager — CRUD for artwork/portfolio images (modal-based editing)
 */
import { artworks as builtInArtworks } from '../../data/artworks.ts'
import type { Artwork } from '../../data/artworks.ts'
import { getAdminArtworks, saveAdminArtworks, downloadAsJSON } from '../data/bridge.ts'
import { showToast } from './Toast.ts'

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
              <td>${a.date}</td>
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
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id')!
        if (!confirm(`Delete artwork "${id}"?`)) return
        const data = getAdminArtworks().length > 0 ? getAdminArtworks() : builtInArtworks
        saveAdminArtworks(data.filter(a => a.id !== id))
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

    mc.innerHTML = `
      <div class="admin-modal-overlay" id="aw-modal-overlay">
        <div class="admin-modal">
          <div class="admin-modal-header">
            <h3>${existing ? 'Edit Artwork' : 'New Artwork'}</h3>
            <button class="admin-modal-close" id="aw-modal-close"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <div class="admin-modal-body">
            <div class="admin-modal-grid">
              <div class="admin-input-group">
                <label>ID</label><input class="admin-input" id="aw-id" value="${d.id}" />
              </div>
              <div class="admin-input-group">
                <label>Category</label>
                <select class="admin-input" id="aw-cat">${CATEGORIES.map(c => `<option ${d.category===c?'selected':''}>${c}</option>`).join('')}</select>
              </div>
              <div class="admin-input-group">
                <label>Title (EN)</label><input class="admin-input" id="aw-tEn" value="${esc(tEn)}" />
              </div>
              <div class="admin-input-group">
                <label>Title (ZH)</label><input class="admin-input" id="aw-tZh" value="${esc(tZh)}" />
              </div>
              <div class="admin-input-group">
                <label>Image URL</label><input class="admin-input" id="aw-url" value="${d.url}" />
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
              <div class="admin-input-group">
                <label>Description (EN)</label><textarea class="admin-input" id="aw-dEn" rows="2">${esc(dEn)}</textarea>
              </div>
              <div class="admin-input-group">
                <label>Description (ZH)</label><textarea class="admin-input" id="aw-dZh" rows="2">${esc(dZh)}</textarea>
              </div>
              <div class="admin-input-group">
                <label>External URLs (comma-separated)</label>
                <input class="admin-input" id="aw-ext" value="${Array.isArray(d.externalUrl) ? d.externalUrl.join(', ') : d.externalUrl || ''}" />
              </div>
              <div class="admin-checkbox">
                <input type="checkbox" id="aw-feat" ${d.featured ? 'checked' : ''} />
                <label>Featured in Carousel</label>
              </div>
            </div>
          </div>
          <div class="admin-modal-actions">
            <button class="admin-btn admin-btn-secondary" id="aw-modal-cancel">Cancel</button>
            <button class="admin-btn admin-btn-primary" id="aw-modal-save"><i class="fa-solid fa-floppy-disk"></i> Save</button>
          </div>
        </div>
      </div>
    `

    const close = () => { mc.innerHTML = '' }
    document.getElementById('aw-modal-close')?.addEventListener('click', close)
    document.getElementById('aw-modal-cancel')?.addEventListener('click', close)
    document.getElementById('aw-modal-overlay')?.addEventListener('click', e => { if (e.target === e.currentTarget) close() })

    document.getElementById('aw-modal-save')?.addEventListener('click', () => {
      const updated: Artwork = {
        id: (document.getElementById('aw-id') as HTMLInputElement).value,
        url: (document.getElementById('aw-url') as HTMLInputElement).value,
        thumbnail: (document.getElementById('aw-thumb') as HTMLInputElement).value,
        title: { en: (document.getElementById('aw-tEn') as HTMLInputElement).value, zh: (document.getElementById('aw-tZh') as HTMLInputElement).value },
        description: { en: (document.getElementById('aw-dEn') as HTMLTextAreaElement).value, zh: (document.getElementById('aw-dZh') as HTMLTextAreaElement).value },
        date: (document.getElementById('aw-date') as HTMLInputElement).value,
        category: (document.getElementById('aw-cat') as HTMLSelectElement).value as Artwork['category'],
        aspectRatio: parseFloat((document.getElementById('aw-ratio') as HTMLInputElement).value) || 1,
        featured: (document.getElementById('aw-feat') as HTMLInputElement).checked,
        externalUrl: (document.getElementById('aw-ext') as HTMLInputElement).value.split(',').map(s => s.trim()).filter(Boolean),
      }
      const all = getAdminArtworks().length > 0 ? getAdminArtworks() : [...builtInArtworks]
      const idx = all.findIndex(a => a.id === updated.id)
      if (idx >= 0) all[idx] = updated; else all.unshift(updated)
      saveAdminArtworks(all)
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

function esc(s: string): string {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
}

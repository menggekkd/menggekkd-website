/**
 * EmbedManager — CRUD for embedded media (modal-based editing)
 */
import { embeds as builtInEmbeds } from '../../data/embeds.ts'
import type { EmbedItem, EmbedType } from '../../data/embeds.ts'
import { getAdminEmbeds, saveAdminEmbeds, downloadAsJSON } from '../data/bridge.ts'
import { showToast } from './Toast.ts'

const TYPES: EmbedType[] = ['youtube', 'bilibili', 'sketchfab', 'generic']

export async function renderEmbedManager(container: HTMLElement): Promise<void> {
  const embeds = getAdminEmbeds().length > 0 ? getAdminEmbeds() : builtInEmbeds

  container.innerHTML = `
    <div class="admin-card">
      <div class="admin-card-header">
        <h3><i class="fa-solid fa-code"></i> Embedded Media</h3>
        <div class="admin-toolbar">
          <span style="font-size:0.82rem;color:var(--a-text-2)">${embeds.length} embeds</span>
          <button class="admin-btn admin-btn-secondary admin-btn-sm" id="em-export-btn"><i class="fa-solid fa-download"></i> Export</button>
          <button class="admin-btn admin-btn-primary admin-btn-sm" id="em-new-btn"><i class="fa-solid fa-plus"></i> New</button>
        </div>
      </div>
      <div class="admin-table-wrap" id="em-table-container"></div>
    </div>
    <div id="em-modal-container"></div>
  `

  function refreshTable(): void {
    const data = getAdminEmbeds().length > 0 ? getAdminEmbeds() : builtInEmbeds
    if (data.length === 0) {
      document.getElementById('em-table-container')!.innerHTML = `
        <div class="admin-empty-state">
          <i class="fa-solid fa-code"></i>
          <h3>No embeds yet</h3>
          <p>Add your first embedded media (YouTube, Bilibili, Sketchfab) to showcase videos and 3D models.</p>
          <button class="admin-btn admin-btn-primary" id="em-empty-new-btn">
            <i class="fa-solid fa-plus"></i> Create First Embed
          </button>
        </div>`
      document.getElementById('em-empty-new-btn')?.addEventListener('click', () => openModal())
      return
    }
    document.getElementById('em-table-container')!.innerHTML = `
      <table class="admin-table">
        <thead><tr><th>ID</th><th>Type</th><th>Title</th><th>URL</th><th></th></tr></thead>
        <tbody>${data.map(e => `
          <tr>
            <td><code style="font-size:0.7rem">${e.id}</code></td>
            <td><span style="font-size:0.68rem;color:var(--a-accent);font-weight:600;text-transform:uppercase">${e.type}</span></td>
            <td>${esc(typeof e.title==='string'?e.title:e.title.en)}</td>
            <td><code style="font-size:0.68rem">${e.iframeUrl.slice(0,50)}${e.iframeUrl.length>50?'...':''}</code></td>
            <td>
              <button class="admin-btn admin-btn-secondary admin-btn-xs em-edit-btn" data-id="${e.id}"><i class="fa-solid fa-pen"></i></button>
              <button class="admin-btn admin-btn-danger admin-btn-xs em-del-btn" data-id="${e.id}"><i class="fa-solid fa-trash"></i></button>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>`
    document.querySelectorAll('.em-edit-btn').forEach(b => b.addEventListener('click', () => openModal(b.getAttribute('data-id')!)))
    document.querySelectorAll('.em-del-btn').forEach(b => b.addEventListener('click', async () => {
      const id = b.getAttribute('data-id')!; if (!confirm(`Delete "${id}"?`)) return
      await saveAdminEmbeds((getAdminEmbeds().length>0?getAdminEmbeds():builtInEmbeds).filter(e => e.id !== id))
      showToast('Embed deleted', 'success'); refreshTable()
    }))
  }

  function openModal(editId?: string): void {
    const mc = document.getElementById('em-modal-container')!
    const existing = editId ? (getAdminEmbeds().length>0?getAdminEmbeds():builtInEmbeds).find(e=>e.id===editId) : null
    const d = existing || { id:`em-${Date.now()}`, type:'youtube' as EmbedType, iframeUrl:'', aspectRatio:16/9, title:{en:'',zh:''} }
    const tEn = typeof d.title==='string'?d.title:(d.title?.en??''); const tZh = typeof d.title==='string'?d.title:(d.title?.zh??'')

    mc.innerHTML = `
      <div class="admin-modal-overlay" id="em-overlay">
        <div class="admin-modal">
          <div class="admin-modal-header"><h3>${existing?'Edit Embed':'New Embed'}</h3><button class="admin-modal-close" id="em-close"><i class="fa-solid fa-xmark"></i></button></div>
          <div class="admin-modal-body">
            <div class="admin-modal-grid">
              <div class="admin-input-group"><label>ID</label><input class="admin-input" id="em-id" value="${d.id}" /></div>
              <div class="admin-input-group"><label>Type</label><select class="admin-input" id="em-type">${TYPES.map(t=>`<option ${d.type===t?'selected':''}>${t}</option>`).join('')}</select></div>
              <div class="admin-input-group"><label>Title (EN)</label><input class="admin-input" id="em-tEn" value="${esc(tEn)}" /></div>
              <div class="admin-input-group"><label>Title (ZH)</label><input class="admin-input" id="em-tZh" value="${esc(tZh)}" /></div>
              <div class="admin-input-group" style="grid-column:1/-1"><label>Iframe URL</label><input class="admin-input" id="em-iframe" value="${d.iframeUrl}" /></div>
              <div class="admin-input-group"><label>External URL</label><input class="admin-input" id="em-ext" value="${d.externalUrl||''}" /></div>
              <div class="admin-input-group"><label>Aspect Ratio</label><input type="number" step="0.01" class="admin-input" id="em-ratio" value="${d.aspectRatio}" /></div>
            </div>
          </div>
          <div class="admin-modal-actions">
            <button class="admin-btn admin-btn-secondary" id="em-cancel">Cancel</button>
            <button class="admin-btn admin-btn-primary" id="em-save"><i class="fa-solid fa-floppy-disk"></i> Save</button>
          </div>
        </div>
      </div>`

    const close = () => { mc.innerHTML = '' }
    document.getElementById('em-close')?.addEventListener('click', close)
    document.getElementById('em-cancel')?.addEventListener('click', close)
    document.getElementById('em-overlay')?.addEventListener('click', e => { if(e.target===e.currentTarget) close() })
    document.getElementById('em-save')?.addEventListener('click', async () => {
      const updated: EmbedItem = {
        id:(document.getElementById('em-id') as HTMLInputElement).value,
        type:(document.getElementById('em-type') as HTMLSelectElement).value as EmbedType,
        iframeUrl:(document.getElementById('em-iframe') as HTMLInputElement).value,
        externalUrl:(document.getElementById('em-ext') as HTMLInputElement).value||undefined,
        title:{en:(document.getElementById('em-tEn') as HTMLInputElement).value,zh:(document.getElementById('em-tZh') as HTMLInputElement).value},
        aspectRatio:parseFloat((document.getElementById('em-ratio') as HTMLInputElement).value)||16/9,
      }
      const all = getAdminEmbeds().length>0?getAdminEmbeds():[...builtInEmbeds]
      const idx = all.findIndex(e=>e.id===updated.id)
      if(idx>=0) all[idx]=updated; else all.unshift(updated)
      await saveAdminEmbeds(all); showToast(`Embed saved`,'success'); close(); refreshTable()
    })
  }

  document.getElementById('em-export-btn')?.addEventListener('click', ()=>{
    downloadAsJSON(getAdminEmbeds().length>0?getAdminEmbeds():builtInEmbeds,'embeds-export.json'); showToast('Exported','success')
  })
  document.getElementById('em-new-btn')?.addEventListener('click', ()=>openModal())
  refreshTable()
}
function esc(s:string):string{ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;') }

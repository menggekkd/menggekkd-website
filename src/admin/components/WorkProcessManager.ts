/**
 * WorkProcessManager — CRUD for work process comparisons (modal-based)
 */
import { workProcesses as builtInWP } from '../../data/work-process.ts'
import type { IWorkProcess } from '../../data/work-process.ts'
import type { IProcessLayer } from '../../components/WorkProcessView.ts'
import { getAdminWorkProcesses, saveAdminWorkProcesses, downloadAsJSON } from '../data/bridge.ts'
import { showToast } from './Toast.ts'

export async function renderWorkProcessManager(container: HTMLElement): Promise<void> {
  const processes = getAdminWorkProcesses().length > 0 ? getAdminWorkProcesses() : builtInWP

  container.innerHTML = `
    <div class="admin-card">
      <div class="admin-card-header">
        <h3><i class="fa-solid fa-images"></i> Work Process</h3>
        <div class="admin-toolbar">
          <span style="font-size:0.82rem;color:var(--a-text-2)">${processes.length} processes</span>
          <button class="admin-btn admin-btn-secondary admin-btn-sm" id="wp-export-btn"><i class="fa-solid fa-download"></i> Export</button>
          <button class="admin-btn admin-btn-primary admin-btn-sm" id="wp-new-btn"><i class="fa-solid fa-plus"></i> New</button>
        </div>
      </div>
      <div class="admin-table-wrap" id="wp-table-container"></div>
    </div>
    <div id="wp-modal-container"></div>
  `

  function refreshTable(): void {
    const data = getAdminWorkProcesses().length > 0 ? getAdminWorkProcesses() : builtInWP
    if (data.length === 0) {
      document.getElementById('wp-table-container')!.innerHTML = `
        <div class="admin-empty-state">
          <i class="fa-solid fa-layer-group"></i>
          <h3>No work processes yet</h3>
          <p>Add a before-and-after work process to showcase your 3D modeling workflow stages.</p>
          <button class="admin-btn admin-btn-primary" id="wp-empty-new-btn">
            <i class="fa-solid fa-plus"></i> Create First Process
          </button>
        </div>`
      document.getElementById('wp-empty-new-btn')?.addEventListener('click', () => openModal())
      return
    }
    document.getElementById('wp-table-container')!.innerHTML = `
      <table class="admin-table">
        <thead><tr><th>ID</th><th>Title</th><th>Category</th><th>Layers</th><th>Date</th><th></th></tr></thead>
        <tbody>${data.map(w=>`
          <tr>
            <td><code style="font-size:0.7rem">${w.id}</code></td>
            <td>${esc(typeof w.title==='string'?w.title:w.title.en)}</td>
            <td>${w.category}</td>
            <td>${w.layers.length} layers</td>
            <td class="col-mono">${w.date}</td>
            <td>
              <button class="admin-btn admin-btn-secondary admin-btn-xs wp-edit-btn" data-id="${w.id}"><i class="fa-solid fa-pen"></i></button>
              <button class="admin-btn admin-btn-danger admin-btn-xs wp-del-btn" data-id="${w.id}"><i class="fa-solid fa-trash"></i></button>
            </td>
          </tr>`).join('')}
        </tbody>
      </table>`
    document.querySelectorAll('.wp-edit-btn').forEach(b=>b.addEventListener('click',()=>openModal(b.getAttribute('data-id')!)))
    document.querySelectorAll('.wp-del-btn').forEach(b=>b.addEventListener('click',async()=>{
      const id=b.getAttribute('data-id')!;if(!confirm(`Delete "${id}"?`))return
      await saveAdminWorkProcesses((getAdminWorkProcesses().length>0?getAdminWorkProcesses():builtInWP).filter(w=>w.id!==id))
      showToast('Deleted','success');refreshTable()
    }))
  }

  function openModal(editId?:string): void {
    const mc = document.getElementById('wp-modal-container')!
    const all = getAdminWorkProcesses().length>0?getAdminWorkProcesses():builtInWP
    const existing = editId ? all.find(w=>w.id===editId) : null
    const d = existing || { id:`wp-${Date.now()}`, title:{en:'',zh:''}, description:{en:'',zh:''}, date:new Date().toISOString().slice(0,10), category:'3d' as IWorkProcess['category'], layers:[] as IProcessLayer[] }
    const tEn=typeof d.title==='string'?d.title:(d.title?.en??''); const tZh=typeof d.title==='string'?d.title:(d.title?.zh??'')

    mc.innerHTML = `
      <div class="admin-modal-overlay" id="wp-overlay">
        <div class="admin-modal admin-modal-wide">
          <div class="admin-modal-header"><h3>${existing?'Edit Process':'New Process'}</h3><button class="admin-modal-close" id="wp-close"><i class="fa-solid fa-xmark"></i></button></div>
          <div class="admin-modal-body">
            <div class="admin-modal-grid">
              <div class="admin-input-group"><label>ID</label><input class="admin-input" id="wp-id" value="${d.id}" /></div>
              <div class="admin-input-group"><label>Category</label><input class="admin-input" id="wp-cat" value="${d.category}" /></div>
              <div class="admin-input-group"><label>Title (EN)</label><input class="admin-input" id="wp-tEn" value="${esc(tEn)}" /></div>
              <div class="admin-input-group"><label>Title (ZH)</label><input class="admin-input" id="wp-tZh" value="${esc(tZh)}" /></div>
              <div class="admin-input-group"><label>Date</label><input type="date" class="admin-input" id="wp-date" value="${d.date}" /></div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:8px">
              <span style="font-size:0.7rem;font-weight:700;color:var(--a-text-3);text-transform:uppercase;letter-spacing:0.07em">Layers</span>
              <button class="admin-btn admin-btn-secondary admin-btn-sm" id="wp-add-layer"><i class="fa-solid fa-plus"></i> Add</button>
            </div>
            <div id="wp-layers"></div>
          </div>
          <div class="admin-modal-actions">
            <button class="admin-btn admin-btn-secondary" id="wp-cancel">Cancel</button>
            <button class="admin-btn admin-btn-primary" id="wp-save"><i class="fa-solid fa-floppy-disk"></i> Save</button>
          </div>
        </div>
      </div>`

    let layers: IProcessLayer[] = [...d.layers]
    const lc = document.getElementById('wp-layers')!
    const renderLayers = (): void => {
      lc.innerHTML = layers.map((l,i)=>`
        <div style="display:flex;gap:6px;align-items:center;margin-bottom:6px;padding:8px;background:var(--a-glass);border-radius:var(--a-radius);box-shadow:inset 0 0 0 1px var(--a-divider)">
          <span style="font-size:0.7rem;color:var(--a-text-3);min-width:18px">#${i+1}</span>
          <input class="admin-input wp-l-url" value="${l.imageUrl}" placeholder="Image URL" style="flex:1;font-size:0.8rem" />
          <input class="admin-input wp-l-en" value="${typeof l.label==='string'?l.label:l.label.en}" placeholder="Label EN" style="width:90px;font-size:0.8rem" />
          <input class="admin-input wp-l-zh" value="${typeof l.label==='string'?l.label:l.label.zh}" placeholder="Label ZH" style="width:90px;font-size:0.8rem" />
          <input type="number" class="admin-input wp-l-z" value="${l.zIndex}" placeholder="Z" style="width:44px;font-size:0.8rem" />
          <button class="admin-btn admin-btn-danger admin-btn-xs wp-rm"><i class="fa-solid fa-xmark"></i></button>
        </div>`).join('')
      document.querySelectorAll('.wp-rm').forEach((b,i)=>b.addEventListener('click',()=>{layers.splice(i,1);renderLayers()}))
    }
    renderLayers()
    document.getElementById('wp-add-layer')?.addEventListener('click',()=>{layers.push({imageUrl:'',label:{en:'',zh:''},zIndex:layers.length+1});renderLayers()})

    const close=()=>{mc.innerHTML=''}
    document.getElementById('wp-close')?.addEventListener('click',close)
    document.getElementById('wp-cancel')?.addEventListener('click',close)
    document.getElementById('wp-overlay')?.addEventListener('click',e=>{if(e.target===e.currentTarget)close()})
    document.getElementById('wp-save')?.addEventListener('click',async()=>{
      const urls=document.querySelectorAll('.wp-l-url') as NodeListOf<HTMLInputElement>
      const ens=document.querySelectorAll('.wp-l-en') as NodeListOf<HTMLInputElement>
      const zhs=document.querySelectorAll('.wp-l-zh') as NodeListOf<HTMLInputElement>
      const zs=document.querySelectorAll('.wp-l-z') as NodeListOf<HTMLInputElement>
      const upd: IProcessLayer[] = []
      urls.forEach((_,i)=>{upd.push({imageUrl:urls[i].value,label:{en:ens[i].value,zh:zhs[i].value},zIndex:parseInt(zs[i].value)||i+1})})

      const updated: IWorkProcess = {
        id:(document.getElementById('wp-id') as HTMLInputElement).value,
        title:{en:(document.getElementById('wp-tEn') as HTMLInputElement).value,zh:(document.getElementById('wp-tZh') as HTMLInputElement).value},
        description:{en:'',zh:''},
        date:(document.getElementById('wp-date') as HTMLInputElement).value,
        category:(document.getElementById('wp-cat') as HTMLInputElement).value as IWorkProcess['category'],
        layers:upd,
      }
      const allData = getAdminWorkProcesses().length>0?getAdminWorkProcesses():[...builtInWP]
      const idx=allData.findIndex(w=>w.id===updated.id)
      if(idx>=0) allData[idx]=updated; else allData.unshift(updated)
      await saveAdminWorkProcesses(allData); showToast(`Saved`,'success'); close(); refreshTable()
    })
  }

  document.getElementById('wp-export-btn')?.addEventListener('click',()=>{
    downloadAsJSON(getAdminWorkProcesses().length>0?getAdminWorkProcesses():builtInWP,'work-processes.json');showToast('Exported','success')
  })
  document.getElementById('wp-new-btn')?.addEventListener('click',()=>openModal())
  refreshTable()
}
function esc(s:string):string{return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}

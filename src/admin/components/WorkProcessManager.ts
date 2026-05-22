/**
 * WorkProcessManager — CRUD for work process comparisons (modal-based)
 * v2: bilingual tabs, cleaner layers UI, live preview
 */
import { workProcesses as builtInWP } from '../../data/work-process.ts'
import type { IWorkProcess } from '../../data/work-process.ts'
import type { IProcessLayer } from '../../components/WorkProcessView.ts'
import { WorkProcessView } from '../../components/WorkProcessView.ts'
import { getAdminWorkProcesses, saveAdminWorkProcesses, downloadAsJSON } from '../data/bridge.ts'
import { showToast } from './Toast.ts'
import { getLang } from '../../data/i18n.ts'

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
    const tEn=typeof d.title==='string'?d.title:(d.title?.en??'')
    const tZh=typeof d.title==='string'?d.title:(d.title?.zh??'')
    const dEn=typeof d.description==='string'?d.description:(d.description?.en??'')
    const dZh=typeof d.description==='string'?d.description:(d.description?.zh??'')
    const lang = getLang()

    mc.innerHTML = `
      <div class="admin-modal-overlay" id="wp-overlay">
        <div class="admin-modal" style="max-width:900px">
          <div class="admin-modal-header"><h3>${existing?(lang==='zh'?'编辑过程':'Edit Process'):(lang==='zh'?'新建过程':'New Process')}</h3><button class="admin-modal-close" id="wp-close"><i class="fa-solid fa-xmark"></i></button></div>
          <div class="admin-modal-body" style="display:flex;gap:20px">
            <!-- Left: form -->
            <div style="flex:1;min-width:0">
              <!-- Language tabs -->
              <div style="display:flex;gap:4px;margin-bottom:8px">
                <button class="admin-btn admin-btn-sm admin-btn-secondary wp-lang-tab active" data-lang="en">EN</button>
                <button class="admin-btn admin-btn-sm admin-btn-secondary wp-lang-tab" data-lang="zh">中文</button>
              </div>
              <!-- EN panel -->
              <div class="wp-lang-panel" data-lang="en">
                <div class="admin-input-group"><label>Title (EN)</label><input class="admin-input" id="wp-tEn" value="${esc(tEn)}" /></div>
                <div class="admin-input-group"><label>Description (EN)</label><textarea class="admin-input" id="wp-dEn" rows="2">${esc(dEn)}</textarea></div>
              </div>
              <!-- ZH panel -->
              <div class="wp-lang-panel" data-lang="zh" style="display:none">
                <div class="admin-input-group"><label>标题 (中文)</label><input class="admin-input" id="wp-tZh" value="${esc(tZh)}" /></div>
                <div class="admin-input-group"><label>描述 (中文)</label><textarea class="admin-input" id="wp-dZh" rows="2">${esc(dZh)}</textarea></div>
              </div>
              <!-- Shared -->
              <div style="display:flex;gap:8px">
                <div class="admin-input-group" style="flex:1"><label>ID</label><input class="admin-input" id="wp-id" value="${d.id}" /></div>
                <div class="admin-input-group" style="flex:1"><label>Category</label><input class="admin-input" id="wp-cat" value="${d.category}" /></div>
                <div class="admin-input-group" style="flex:1"><label>Date</label><input type="date" class="admin-input" id="wp-date" value="${d.date}" /></div>
              </div>
              <!-- Layers -->
              <div style="display:flex;align-items:center;justify-content:space-between;margin-top:12px;margin-bottom:4px">
                <span style="font-size:0.72rem;font-weight:700;color:var(--a-text-3);text-transform:uppercase;letter-spacing:0.06em">Layers</span>
                <button class="admin-btn admin-btn-secondary admin-btn-sm" id="wp-add-layer"><i class="fa-solid fa-plus"></i> Add</button>
              </div>
              <div id="wp-layers"></div>
            </div>
            <!-- Right: live preview -->
            <div style="flex:1;min-width:280px;display:flex;flex-direction:column;gap:12px">
              <div style="font-size:0.72rem;font-weight:700;color:var(--a-text-3);text-transform:uppercase;letter-spacing:0.06em">Preview</div>
              <div id="wp-preview" style="flex:1;border-radius:var(--a-radius);overflow:hidden;background:var(--a-glass);min-height:200px;display:flex;align-items:center;justify-content:center">
                <span style="color:var(--a-text-3);font-size:0.8rem">Add layers to preview</span>
              </div>
            </div>
          </div>
          <div class="admin-modal-actions">
            <button class="admin-btn admin-btn-secondary" id="wp-cancel">Cancel</button>
            <button class="admin-btn admin-btn-primary" id="wp-save"><i class="fa-solid fa-floppy-disk"></i> Save</button>
          </div>
        </div>
      </div>`

    // ── Language tabs ────────────────────────────────────────────────────
    mc.querySelectorAll('.wp-lang-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        mc.querySelectorAll('.wp-lang-tab').forEach(b => b.classList.remove('active'))
        btn.classList.add('active')
        const targetLang = btn.getAttribute('data-lang')
        mc.querySelectorAll('.wp-lang-panel').forEach(p => {
          (p as HTMLElement).style.display = p.getAttribute('data-lang') === targetLang ? '' : 'none'
        })
      })
    })

    // ── Layers with WorkProcessView preview ──────────────────────────────
    let layers: IProcessLayer[] = [...d.layers]
    let previewView: WorkProcessView | null = null
    const lc = document.getElementById('wp-layers')!
    const preview = document.getElementById('wp-preview')!

    function updatePreview(): void {
      // Destroy existing preview
      if (previewView) {
        previewView = null
      }
      if (layers.length === 0) {
        preview.innerHTML = '<span style="color:var(--a-text-3);font-size:0.8rem">Add layers to preview</span>'
        return
      }
      // Rebuild preview container
      preview.innerHTML = ''
      const wrapper = document.createElement('div')
      wrapper.style.cssText = 'width:100%;aspect-ratio:16/10;position:relative'
      preview.appendChild(wrapper)
      try {
        previewView = new WorkProcessView({
          container: wrapper,
          layers: [...layers],
        })
      } catch {
        preview.innerHTML = '<span style="color:var(--a-text-3);font-size:0.8rem">Invalid layers</span>'
      }
    }

    const renderLayers = (): void => {
      lc.innerHTML = layers.map((l,i)=>`
        <div style="display:flex;gap:6px;align-items:center;margin-bottom:4px;padding:6px 8px;background:var(--a-glass);border-radius:var(--a-radius)">
          <span style="font-size:0.7rem;color:var(--a-text-3);min-width:20px;text-align:center">#${i+1}</span>
          <input class="admin-input wp-l-url" value="${l.imageUrl}" placeholder="Image URL" style="flex:1;font-size:0.8rem" />
          <input class="admin-input wp-l-en" value="${typeof l.label==='string'?l.label:l.label.en}" placeholder="Label EN" style="width:85px;font-size:0.8rem" />
          <input class="admin-input wp-l-zh" value="${typeof l.label==='string'?l.label:l.label.zh}" placeholder="Label ZH" style="width:85px;font-size:0.8rem" />
          <input type="number" class="admin-input wp-l-z" value="${l.zIndex}" placeholder="Z" style="width:52px;font-size:0.8rem;text-align:center" />
          <button class="admin-btn admin-btn-danger admin-btn-xs wp-rm" title="Remove"><i class="fa-solid fa-xmark"></i></button>
        </div>`).join('')
      document.querySelectorAll('.wp-rm').forEach((b,i)=>b.addEventListener('click',()=>{layers.splice(i,1);renderLayers();updatePreview()}))
      // Live update on input → rebuild preview
      lc.querySelectorAll('input').forEach(inp => {
        inp.addEventListener('input', () => {
          const allUrls = lc.querySelectorAll('.wp-l-url') as NodeListOf<HTMLInputElement>
          const allZs = lc.querySelectorAll('.wp-l-z') as NodeListOf<HTMLInputElement>
          allUrls.forEach((_,j)=>{ layers[j].imageUrl=allUrls[j].value; layers[j].zIndex=parseInt(allZs[j].value)||j+1 })
          updatePreview()
        })
      })
    }
    renderLayers(); updatePreview()
    document.getElementById('wp-add-layer')?.addEventListener('click',()=>{layers.push({imageUrl:'',label:{en:'',zh:''},zIndex:layers.length+1});renderLayers();updatePreview()})

    // ── Close / Save ────────────────────────────────────────────────────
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
        description:{en:(document.getElementById('wp-dEn') as HTMLInputElement).value,zh:(document.getElementById('wp-dZh') as HTMLInputElement).value},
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

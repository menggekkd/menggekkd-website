/**
 * AssetManager — Resource management
 */
import { getLocalAssets, saveLocalAsset, deleteLocalAsset } from '../utils/api.ts'
import type { AssetRecord } from '../utils/api.ts'
import { showToast } from './Toast.ts'

export async function renderAssetManager(container: HTMLElement): Promise<void> {
  const assets = getLocalAssets()
  container.innerHTML = `
    <div class="admin-card">
      <div class="admin-card-header">
        <h3><i class="fa-solid fa-folder-tree"></i> Asset Manager</h3>
        <button class="admin-btn admin-btn-primary admin-btn-sm" id="ast-new-btn"><i class="fa-solid fa-plus"></i> Add</button>
      </div>
      <div id="ast-table">${assets.length===0?'<div class="admin-empty-state"><i class="fa-solid fa-folder-open"></i><h3>No assets yet</h3><p>Add assets to organize and manage your media resources.</p></div>':`<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Name</th><th>Type</th><th>URL</th><th>Updated</th><th></th></tr></thead><tbody>${assets.map(a=>`<tr><td><strong>${a.name}</strong></td><td><span style="font-size:0.68rem;color:var(--a-accent);font-weight:600;text-transform:uppercase">${a.type}</span></td><td><code style="font-size:0.68rem">${a.url.slice(0,40)}${a.url.length>40?'...':''}</code></td><td>${new Date(a.updatedAt).toLocaleDateString()}</td><td><button class="admin-btn admin-btn-secondary admin-btn-xs ast-edit" data-name="${a.name}"><i class="fa-solid fa-pen"></i></button><button class="admin-btn admin-btn-danger admin-btn-xs ast-del" data-name="${a.name}"><i class="fa-solid fa-trash"></i></button></td></tr>`).join('')}</tbody></table></div>`}</div>
    </div>
    <div id="ast-modal-container"></div>`

  document.getElementById('ast-new-btn')?.addEventListener('click',()=>openModal())
  document.querySelectorAll('.ast-edit').forEach(b=>b.addEventListener('click',()=>openModal(b.getAttribute('data-name')!)))
  document.querySelectorAll('.ast-del').forEach(b=>b.addEventListener('click',()=>{const n=b.getAttribute('data-name')!;if(!confirm(`Delete "${n}"?`))return;deleteLocalAsset(n);showToast('Deleted','success');renderAssetManager(container)}))

  function openModal(existName?:string):void{
    const mc=document.getElementById('ast-modal-container')!
    const existing=existName?getLocalAssets().find(a=>a.name===existName):null
    mc.innerHTML=`
      <div class="admin-modal-overlay" id="ast-overlay">
        <div class="admin-modal">
          <div class="admin-modal-header"><h3>${existing?'Edit Asset':'Add Asset'}</h3><button class="admin-modal-close" id="ast-close"><i class="fa-solid fa-xmark"></i></button></div>
          <div class="admin-modal-body">
            <div class="admin-input-group"><label>Name</label><input class="admin-input" id="ast-name" value="${existing?.name||''}" ${existing?'readonly':''} /></div>
            <div class="admin-input-group"><label>Type</label><select class="admin-input" id="ast-type"><option value="image" ${existing?.type==='image'?'selected':''}>Image</option><option value="video" ${existing?.type==='video'?'selected':''}>Video</option><option value="model" ${existing?.type==='model'?'selected':''}>3D Model</option><option value="other" ${existing?.type==='other'?'selected':''}>Other</option></select></div>
            <div class="admin-input-group"><label>URL</label><input class="admin-input" id="ast-url" value="${existing?.url||''}" placeholder="https://..." /></div>
          </div>
          <div class="admin-modal-actions">
            <button class="admin-btn admin-btn-secondary" id="ast-cancel">Cancel</button>
            <button class="admin-btn admin-btn-primary" id="ast-save"><i class="fa-solid fa-floppy-disk"></i> ${existing?'Update':'Create'}</button>
          </div>
        </div>
      </div>`
    const close=()=>{mc.innerHTML=''}
    document.getElementById('ast-close')?.addEventListener('click',close)
    document.getElementById('ast-cancel')?.addEventListener('click',close)
    document.getElementById('ast-overlay')?.addEventListener('click',e=>{if(e.target===e.currentTarget)close()})
    document.getElementById('ast-save')?.addEventListener('click',()=>{
      const n=(document.getElementById('ast-name') as HTMLInputElement).value.trim()
      if(!n){showToast('Name required','error');return}
      saveLocalAsset({id:existing?.id||crypto.randomUUID(),name:n,type:(document.getElementById('ast-type') as HTMLSelectElement).value as AssetRecord['type'],url:(document.getElementById('ast-url') as HTMLInputElement).value,meta:existing?.meta||{},updatedAt:new Date().toISOString()})
      showToast(`Saved "${n}"`,'success');close();renderAssetManager(container)
    })
  }
}

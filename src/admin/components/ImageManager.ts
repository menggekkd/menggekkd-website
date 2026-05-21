/**
 * ImageManager — Image hosting with drag-drop upload
 */
import { getLocalImages, addLocalImages, removeLocalImage } from '../utils/api.ts'
import type { ImageRecord } from '../utils/api.ts'
import { showToast } from './Toast.ts'

let selected: Set<string> = new Set()

export async function renderImageManager(container: HTMLElement): Promise<void> {
  const images = getLocalImages(); selected.clear()
  container.innerHTML = `
    <div class="admin-card">
      <div class="admin-card-header">
        <h3><i class="fa-solid fa-file-image"></i> Image Library</h3>
        <div class="admin-toolbar">
          <span style="font-size:0.82rem;color:var(--a-text-2)">${images.length} images</span>
          <button class="admin-btn admin-btn-danger admin-btn-sm" id="img-del-sel" disabled><i class="fa-solid fa-trash"></i> Delete</button>
        </div>
      </div>
      <div class="admin-upload-zone" id="img-zone">
        <i class="fa-solid fa-cloud-arrow-up"></i><p>Drop images here or click to upload</p>
        <p class="upload-hint">JPG, PNG, WebP, GIF · Max 10MB each</p>
        <input type="file" id="img-input" multiple accept="image/*" style="display:none" />
      </div>
      <div id="img-grid" class="admin-image-grid" style="margin-top:14px"></div>
    </div>`

  const grid = document.getElementById('img-grid')!
  const zone = document.getElementById('img-zone')!
  const fi = document.getElementById('img-input') as HTMLInputElement
  const delB = document.getElementById('img-del-sel') as HTMLButtonElement

  const renderGrid = (): void => {
    const imgs = getLocalImages()
    if(imgs.length===0){
      grid.classList.remove('admin-image-grid')
      grid.style.display = 'block'
      grid.innerHTML='<div class="admin-empty-state"><i class="fa-solid fa-cloud-arrow-up"></i><h3>No images yet</h3><p>Drop files in the upload zone above, or click the button below to start uploading.</p><button class="admin-btn admin-btn-primary" id="img-empty-upload-btn"><i class="fa-solid fa-upload"></i> Upload Images</button></div>'
      document.getElementById('img-empty-upload-btn')?.addEventListener('click',()=>fi.click())
      return
    }
    grid.classList.add('admin-image-grid')
    grid.style.display = ''
    grid.innerHTML = imgs.map(img=>`
      <div class="admin-image-card${selected.has(img.id)?' selected':''}" data-id="${img.id}">
        <img src="${img.url}" alt="${img.filename}" loading="lazy" />
        <div class="img-info"><div class="img-name" title="${img.filename}">${img.filename}</div>
        <div class="img-meta"><span>${fmt(img.size)}</span><span>${new Date(img.uploadedAt).toLocaleDateString()}</span></div></div>
      </div>`).join('')
    grid.querySelectorAll('.admin-image-card').forEach(c=>c.addEventListener('click',()=>{
      const id=c.getAttribute('data-id')!
      if(selected.has(id)){selected.delete(id);c.classList.remove('selected')}else{selected.add(id);c.classList.add('selected')}
      delB.disabled = selected.size===0
    }))
  }
  renderGrid()

  zone.addEventListener('click',()=>fi.click())
  zone.addEventListener('dragover',e=>{e.preventDefault();zone.classList.add('drag-over')})
  zone.addEventListener('dragleave',()=>zone.classList.remove('drag-over'))
  zone.addEventListener('drop',e=>{e.preventDefault();zone.classList.remove('drag-over');if(e.dataTransfer?.files) upload(e.dataTransfer.files)})
  fi.addEventListener('change',()=>{if(fi.files)upload(fi.files);fi.value=''})
  delB.addEventListener('click',()=>{
    if(selected.size===0)return; if(!confirm(`Delete ${selected.size} image(s)?`))return
    selected.forEach(id=>removeLocalImage(id)); showToast(`Deleted ${selected.size} image(s)`,'success')
    selected.clear(); delB.disabled=true; renderGrid()
  })

  async function upload(files:FileList):Promise<void>{
    const recs:ImageRecord[]=[]
    for(const f of Array.from(files)){
      if(!f.type.startsWith('image/'))continue
      if(f.size>10*1024*1024){showToast(`${f.name} exceeds 10MB`,'error');continue}
      recs.push({id:crypto.randomUUID(),filename:f.name,url:await toDataURL(f),size:f.size,uploadedAt:new Date().toISOString()})
    }
    if(recs.length>0){addLocalImages(recs);showToast(`Uploaded ${recs.length} image(s)`,'success');renderGrid()}
  }
}
function toDataURL(f:File):Promise<string>{return new Promise((ok,err)=>{const r=new FileReader();r.onload=()=>ok(r.result as string);r.onerror=err;r.readAsDataURL(f)})}
function fmt(b:number):string{if(b===0)return'0 B';const k=1024,s=['B','KB','MB','GB'];const i=Math.floor(Math.log(b)/Math.log(k));return parseFloat((b/Math.pow(k,i)).toFixed(1))+' '+s[i]}

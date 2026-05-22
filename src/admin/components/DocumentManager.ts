/**
 * DocumentManager — Create & manage documents with full document engine support
 * Supports: badges, meta items, SEO fields, dateDisplay, eyebrow
 */
import { getAdminDocuments, saveAdminDocument, deleteAdminDocument, downloadDocAsMarkdown, adminDocToIDocumentData } from '../data/bridge.ts'
import type { AdminDocument } from '../data/bridge.ts'
import type { IDocumentMeta } from '../../data/document.ts'
import { showToast } from './Toast.ts'

function renderMD(md:string):string {
  return md.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/^### (.+)$/gm,'<h3>$1</h3>').replace(/^## (.+)$/gm,'<h2>$1</h2>').replace(/^# (.+)$/gm,'<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>')
    .replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\[([^\]]+)\]\(([^)]+)\)/g,'<a href="$2" target="_blank">$1</a>')
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g,'<img src="$2" alt="$1">')
    .replace(/^&gt; (.+)$/gm,'<blockquote>$1</blockquote>').replace(/\n\n/g,'</p><p>').replace(/\n/g,'<br>')
}

export async function renderDocumentManager(container: HTMLElement): Promise<void> {
  const docs = getAdminDocuments()
  container.innerHTML = `
    <div class="admin-card">
      <div class="admin-card-header">
        <h3><i class="fa-solid fa-file-lines"></i> Document Pages</h3>
        <div class="admin-toolbar">
          <span style="font-size:0.82rem;color:var(--a-text-2)">${docs.length} documents</span>
          <button class="admin-btn admin-btn-primary admin-btn-sm" id="doc-new-btn"><i class="fa-solid fa-file-circle-plus"></i> Create</button>
        </div>
      </div>
      ${docs.length===0 ? `
        <div class="admin-empty-state">
          <i class="fa-solid fa-file-circle-plus"></i>
          <h3>No documents yet</h3>
          <p>Create your first document and it will automatically generate a public page using the Markdown document engine.</p>
          <button class="admin-btn admin-btn-primary" id="doc-empty-btn">
            <i class="fa-solid fa-plus"></i> Create First Document
          </button>
        </div>` : `
        <div class="admin-table-wrap"><table class="admin-table">
          <thead><tr><th>Slug</th><th>Title</th><th>Created</th><th>Updated</th><th></th></tr></thead>
          <tbody>${docs.map(d=>`
            <tr>
              <td><code>${d.slug}</code></td>
              <td>${esc(typeof d.meta.title==='string'?d.meta.title:d.meta.title.en)}</td>
              <td class="col-mono">${new Date(d.createdAt).toLocaleDateString()}</td>
              <td class="col-mono">${new Date(d.updatedAt).toLocaleDateString()}</td>
              <td>
                <button class="admin-btn admin-btn-secondary admin-btn-xs doc-edit-btn" data-slug="${d.slug}"><i class="fa-solid fa-pen"></i></button>
                <button class="admin-btn admin-btn-secondary admin-btn-xs doc-preview-btn" data-slug="${d.slug}"><i class="fa-solid fa-eye"></i></button>
                <button class="admin-btn admin-btn-secondary admin-btn-xs doc-export-btn" data-slug="${d.slug}"><i class="fa-solid fa-download"></i></button>
                <button class="admin-btn admin-btn-danger admin-btn-xs doc-del-btn" data-slug="${d.slug}"><i class="fa-solid fa-trash"></i></button>
              </td>
            </tr>`).join('')}
          </tbody>
        </table></div>`}
    </div>
    <div id="doc-editor-container"></div>
    <div id="doc-preview-container"></div>`

  const bindBtns = (): void => {
    document.querySelectorAll('.doc-edit-btn').forEach(b=>b.addEventListener('click',()=>openEditor(b.getAttribute('data-slug')!)))
    document.querySelectorAll('.doc-preview-btn').forEach(b=>b.addEventListener('click',()=>openPreview(b.getAttribute('data-slug')!)))
    document.querySelectorAll('.doc-export-btn').forEach(b=>b.addEventListener('click',()=>{
      const slug=b.getAttribute('data-slug')!; const doc=getAdminDocuments().find(d=>d.slug===slug)
      if(doc){downloadDocAsMarkdown(doc);showToast(`Exported ${slug}.md`,'success')}
    }))
    document.querySelectorAll('.doc-del-btn').forEach(b=>b.addEventListener('click',async()=>{
      const slug=b.getAttribute('data-slug')!; if(!confirm(`Delete "${slug}"?`))return
      await deleteAdminDocument(slug);showToast('Deleted','success');renderDocumentManager(container)
    }))
  }
  bindBtns()
  document.getElementById('doc-new-btn')?.addEventListener('click',()=>openEditor())
  document.getElementById('doc-empty-btn')?.addEventListener('click',()=>openEditor())

  function openEditor(editSlug?:string): void {
    const ec = document.getElementById('doc-editor-container')!
    const existing = editSlug ? getAdminDocuments().find(d=>d.slug===editSlug) : null
    const now = new Date().toISOString().slice(0,10)
    const meta = existing?.meta || {
      title:{en:'',zh:''}, summary:{en:'',zh:''}, date:now,
      dateLabel:{en:'Last updated',zh:'最后更新'},
      dateDisplay:{en:new Date().toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'}),zh:new Date().toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric'})},
      badges:[], items:[]
    }
    const tEn = typeof meta.title==='string'?meta.title:(meta.title?.en??'')
    const tZh = typeof meta.title==='string'?meta.title:(meta.title?.zh??'')
    const sEn = meta.summary?(typeof meta.summary==='string'?meta.summary:meta.summary.en):''
    const sZh = meta.summary?(typeof meta.summary==='string'?meta.summary:meta.summary.zh):''
    const ebEn = meta.eyebrow?(typeof meta.eyebrow==='string'?meta.eyebrow:meta.eyebrow.en):''
    const dlEn = meta.dateLabel?(typeof meta.dateLabel==='string'?meta.dateLabel:meta.dateLabel.en):'Last updated'
    const dlZh = meta.dateLabel?(typeof meta.dateLabel==='string'?meta.dateLabel:meta.dateLabel.zh):'最后更新'
    const ddEn = meta.dateDisplay?(typeof meta.dateDisplay==='string'?meta.dateDisplay:meta.dateDisplay.en):''
    const ddZh = meta.dateDisplay?(typeof meta.dateDisplay==='string'?meta.dateDisplay:meta.dateDisplay.zh):''
    const badges = (meta.badges||[]).join(', ')
    const raw = existing?.rawContent || {en:'',zh:''}
    let curLang:'en'|'zh' = 'en'

    ec.innerHTML = `
      <div class="admin-modal-overlay" id="doc-overlay">
        <div class="admin-modal admin-modal-wide">
          <div class="admin-modal-header"><h3>${existing?'Edit Document':'Create Document'}</h3><button class="admin-modal-close" id="doc-close"><i class="fa-solid fa-xmark"></i></button></div>
          <div class="admin-modal-body">
            <div class="admin-modal-grid">
              <div class="admin-input-group"><label>Slug *</label><input class="admin-input" id="doc-slug" value="${existing?.slug||''}" placeholder="my-document" ${existing?'readonly':''} />
                <span style="font-size:0.68rem;color:var(--a-text-3)">URL: /document?slug=<b id="doc-slug-prev">${existing?.slug||'...'}</b></span></div>
              <div class="admin-input-group"><label>Date</label><input type="date" class="admin-input" id="doc-date" value="${meta.date||now}" /></div>
              <div class="admin-input-group"><label>Title (EN)</label><input class="admin-input" id="doc-tEn" value="${esc(tEn)}" /></div>
              <div class="admin-input-group"><label>Title (ZH)</label><input class="admin-input" id="doc-tZh" value="${esc(tZh)}" /></div>
              <div class="admin-input-group"><label>Eyebrow (EN)</label><input class="admin-input" id="doc-ebEn" value="${esc(ebEn)}" placeholder="Optional pre-title" /></div>
              <div class="admin-input-group"><label>Summary (EN)</label><textarea class="admin-input" id="doc-sEn" rows="1">${esc(sEn)}</textarea></div>
              <div class="admin-input-group"><label>Summary (ZH)</label><textarea class="admin-input" id="doc-sZh" rows="1">${esc(sZh)}</textarea></div>
              <div class="admin-input-group"><label>Date Label (EN)</label><input class="admin-input" id="doc-dlEn" value="${esc(dlEn)}" /></div>
              <div class="admin-input-group"><label>Date Label (ZH)</label><input class="admin-input" id="doc-dlZh" value="${esc(dlZh)}" /></div>
              <div class="admin-input-group"><label>Date Display (EN)</label><input class="admin-input" id="doc-ddEn" value="${esc(ddEn)}" placeholder="e.g. May 21, 2026" /></div>
              <div class="admin-input-group"><label>Date Display (ZH)</label><input class="admin-input" id="doc-ddZh" value="${esc(ddZh)}" placeholder="e.g. 2026年5月21日" /></div>
              <div class="admin-input-group"><label>Badges (comma-separated)</label><input class="admin-input" id="doc-badges" value="${esc(badges)}" placeholder="e.g. Internal, Draft" /></div>
              <div class="admin-input-group"><label>SEO Type</label><select class="admin-input" id="doc-seo-type"><option>article</option><option>website</option><option>profile</option></select></div>
              <div class="admin-input-group"><label>SEO Image URL</label><input class="admin-input" id="doc-seo-img" value="" placeholder="https://..." /></div>
            </div>
            <div style="display:flex;gap:8px;margin-top:8px">
              <button class="admin-btn admin-btn-sm" id="doc-lang-en" style="background:var(--a-accent);color:#fff">English</button>
              <button class="admin-btn admin-btn-sm admin-btn-secondary" id="doc-lang-zh">中文</button>
            </div>
            <div class="admin-editor-wrap" style="min-height:350px">
              <div class="admin-editor-pane"><div class="admin-editor-pane-header">Editor</div><textarea class="admin-editor-textarea" id="doc-md"></textarea></div>
              <div class="admin-editor-pane"><div class="admin-editor-pane-header">Preview</div><div class="admin-editor-preview" id="doc-prev"></div></div>
            </div>
          </div>
          <div class="admin-modal-actions">
            <button class="admin-btn admin-btn-secondary" id="doc-cancel">Cancel</button>
            <button class="admin-btn admin-btn-primary" id="doc-save"><i class="fa-solid fa-floppy-disk"></i> Save & Generate Page</button>
          </div>
        </div>
      </div>`

    const edEl = document.getElementById('doc-md') as HTMLTextAreaElement
    const prevEl = document.getElementById('doc-prev')!
    edEl.value = raw[curLang]; prevEl.innerHTML = '<p>'+renderMD(raw[curLang])+'</p>'
    edEl.addEventListener('input',()=>{raw[curLang]=edEl.value;prevEl.innerHTML='<p>'+renderMD(edEl.value)+'</p>'})

    const enB=document.getElementById('doc-lang-en')!, zhB=document.getElementById('doc-lang-zh')!
    enB.addEventListener('click',()=>{raw[curLang]=edEl.value;curLang='en';edEl.value=raw.en;prevEl.innerHTML='<p>'+renderMD(raw.en)+'</p>';enB.style.background='var(--a-accent)';enB.style.color='#fff';zhB.style.background='';zhB.style.color=''})
    zhB.addEventListener('click',()=>{raw[curLang]=edEl.value;curLang='zh';edEl.value=raw.zh;prevEl.innerHTML='<p>'+renderMD(raw.zh)+'</p>';zhB.style.background='var(--a-accent)';zhB.style.color='#fff';enB.style.background='';enB.style.color=''})

    if(!existing){document.getElementById('doc-slug')?.addEventListener('input',e=>{const sp=document.getElementById('doc-slug-prev');if(sp)sp.textContent=(e.target as HTMLInputElement).value||'...'})}

    const close=()=>{ec.innerHTML=''}
    document.getElementById('doc-close')?.addEventListener('click',close)
    document.getElementById('doc-cancel')?.addEventListener('click',close)
    document.getElementById('doc-overlay')?.addEventListener('click',e=>{if(e.target===e.currentTarget)close()})

    document.getElementById('doc-save')?.addEventListener('click',async()=>{
      raw[curLang]=edEl.value
      const slug=(document.getElementById('doc-slug') as HTMLInputElement).value.trim()
      if(!slug){showToast('Slug required','error');return}
      const metaData: IDocumentMeta = {
        title:{en:(document.getElementById('doc-tEn') as HTMLInputElement).value||slug,zh:(document.getElementById('doc-tZh') as HTMLInputElement).value||slug},
        summary:{en:(document.getElementById('doc-sEn') as HTMLTextAreaElement).value,zh:(document.getElementById('doc-sZh') as HTMLTextAreaElement).value},
        date:(document.getElementById('doc-date') as HTMLInputElement).value,
        dateLabel:{en:(document.getElementById('doc-dlEn') as HTMLInputElement).value,zh:(document.getElementById('doc-dlZh') as HTMLInputElement).value},
        dateDisplay:{en:(document.getElementById('doc-ddEn') as HTMLInputElement).value,zh:(document.getElementById('doc-ddZh') as HTMLInputElement).value},
        eyebrow:{en:(document.getElementById('doc-ebEn') as HTMLInputElement).value,zh:''},
        badges:(document.getElementById('doc-badges') as HTMLInputElement).value.split(',').map(s=>s.trim()).filter(Boolean),
      }
      const doc:AdminDocument={slug,meta:metaData,rawContent:{...raw},createdAt:existing?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()}
      await saveAdminDocument(doc);showToast(`Document "${slug}" saved!`,'success');close();renderDocumentManager(container)
    })
  }

  function openPreview(slug:string): void {
    const doc=getAdminDocuments().find(d=>d.slug===slug);if(!doc)return
    const pc=document.getElementById('doc-preview-container')!
    const data=adminDocToIDocumentData(doc,'en')
    pc.innerHTML=`
      <div class="admin-modal-overlay" id="doc-prev-overlay">
        <div class="admin-modal admin-modal-wide">
          <div class="admin-modal-header"><h3>${esc(typeof data.meta.title==='string'?data.meta.title:data.meta.title.en)}</h3>
            <div style="display:flex;gap:8px">
              <button class="admin-btn admin-btn-secondary admin-btn-sm" onclick="window.open('/document?slug=${slug}','_blank')"><i class="fa-solid fa-arrow-up-right-from-square"></i> Open</button>
              <button class="admin-modal-close" id="doc-prev-close"><i class="fa-solid fa-xmark"></i></button>
            </div></div>
          <div style="padding:20px;background:var(--a-bg);border-radius:var(--a-radius-lg);overflow-y:auto;max-height:60vh;font-size:0.88rem;line-height:1.75;box-shadow:inset 0 0 0 1px var(--a-divider)">
            ${data.meta.date?`<p style="color:var(--a-text-3);font-size:0.78rem">${typeof data.meta.dateLabel==='string'?data.meta.dateLabel:data.meta.dateLabel?.en||'Last updated'}: ${data.meta.date}</p>`:''}
            <div style="margin-top:16px">${typeof data.content==='string'?data.content:data.content.en}</div>
          </div>
        </div>
      </div>`
    const close=()=>{pc.innerHTML=''}
    document.getElementById('doc-prev-close')?.addEventListener('click',close)
    document.getElementById('doc-prev-overlay')?.addEventListener('click',e=>{if(e.target===e.currentTarget)close()})
  }
}
function esc(s:string):string{return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}

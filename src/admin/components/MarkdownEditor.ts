/**
 * MarkdownEditor — Split-pane editor with live preview
 */
import { getLocalContent, saveLocalContent, deleteLocalContent } from '../utils/api.ts'
import type { ContentRecord } from '../utils/api.ts'
import { showToast } from './Toast.ts'

const state = { currentSlug: null as string|null, isDirty: false }

export async function renderMarkdownEditor(container: HTMLElement): Promise<void> {
  const items = getLocalContent()

  container.innerHTML = `
    <div class="admin-card">
      <div class="admin-card-header">
        <h3><i class="fa-solid fa-pen-to-square"></i> Markdown Editor</h3>
        <div class="admin-toolbar">
          <select id="md-select" class="admin-input" style="width:auto;min-width:180px">
            <option value="">— New Document —</option>
            ${items.map(c => `<option value="${c.slug}">${c.title||c.slug}</option>`).join('')}
          </select>
          <button class="admin-btn admin-btn-secondary admin-btn-sm" id="md-new-btn"><i class="fa-solid fa-plus"></i> New</button>
          <button class="admin-btn admin-btn-primary admin-btn-sm" id="md-save-btn"><i class="fa-solid fa-floppy-disk"></i> Save</button>
          <button class="admin-btn admin-btn-danger admin-btn-sm" id="md-del-btn" style="display:none"><i class="fa-solid fa-trash"></i></button>
        </div>
      </div>
      <div id="md-meta" style="display:none;display:flex;flex-direction:column;gap:10px;margin-bottom:14px">
        <div class="admin-modal-grid">
          <div class="admin-input-group"><label>Slug</label><input class="admin-input" id="md-slug" placeholder="my-page" /></div>
          <div class="admin-input-group"><label>Title</label><input class="admin-input" id="md-title" placeholder="Page title" /></div>
        </div>
      </div>
      <div class="admin-editor-wrap">
        <div class="admin-editor-pane">
          <div class="admin-editor-pane-header">Editor <span style="font-weight:400;text-transform:none;font-size:0.65rem">Ctrl+S</span></div>
          <textarea class="admin-editor-textarea" id="md-editor" placeholder="Write Markdown here..."></textarea>
        </div>
        <div class="admin-editor-pane">
          <div class="admin-editor-pane-header">Preview</div>
          <div class="admin-editor-preview" id="md-preview"></div>
        </div>
      </div>
    </div>`

  const sel = document.getElementById('md-select') as HTMLSelectElement
  const ed  = document.getElementById('md-editor') as HTMLTextAreaElement
  const prev = document.getElementById('md-preview')!
  const slugI = document.getElementById('md-slug') as HTMLInputElement
  const titleI = document.getElementById('md-title') as HTMLInputElement
  const metaD = document.getElementById('md-meta')!
  const saveB = document.getElementById('md-save-btn') as HTMLButtonElement
  const delB  = document.getElementById('md-del-btn') as HTMLButtonElement

  const updatePreview = () => { prev.innerHTML = '<p>'+renderMD(ed.value)+'</p>' }
  ed.addEventListener('input', () => { state.isDirty = true; updatePreview() })
  ed.addEventListener('keydown', e => { if((e.ctrlKey||e.metaKey)&&e.key==='s'){ e.preventDefault(); saveDoc() } })

  sel.addEventListener('change', () => { const s = sel.value; if(!s){ newDoc(); return }; loadDoc(s) })
  document.getElementById('md-new-btn')?.addEventListener('click', newDoc)
  saveB.addEventListener('click', saveDoc)
  delB.addEventListener('click', () => {
    if(!state.currentSlug||!confirm(`Delete "${state.currentSlug}"?`)) return
    deleteLocalContent(state.currentSlug); showToast('Deleted','success'); newDoc(); refreshSel()
  })

  function newDoc(): void {
    state.currentSlug = null; state.isDirty = false
    ed.value = ''; slugI.value = ''; titleI.value = ''
    metaD.style.display = 'flex'; delB.style.display = 'none'; sel.value = ''; updatePreview()
  }
  function loadDoc(slug: string): void {
    const doc = getLocalContent().find(c=>c.slug===slug); if(!doc) return
    state.currentSlug = doc.slug; state.isDirty = false
    ed.value = doc.body; slugI.value = doc.slug; titleI.value = doc.title
    metaD.style.display = 'flex'; delB.style.display = 'inline-flex'; updatePreview()
  }
  function saveDoc(): void {
    const slug = (slugI.value||state.currentSlug||'').trim(); const title = titleI.value.trim()
    if(!slug){ showToast('Slug required','error'); return }
    const rec: ContentRecord = {
      id: state.currentSlug ? getLocalContent().find(c=>c.slug===state.currentSlug)?.id||crypto.randomUUID() : crypto.randomUUID(),
      slug, title: title||slug, body: ed.value, updatedAt: new Date().toISOString(), category: 'page',
    }
    saveLocalContent(rec); state.currentSlug = slug; state.isDirty = false
    delB.style.display = 'inline-flex'; showToast(`Saved "${title||slug}"`,'success'); refreshSel()
  }
  function refreshSel(): void {
    const items = getLocalContent()
    sel.innerHTML = `<option value="">— New Document —</option>${items.map(c=>`<option value="${c.slug}">${c.title||c.slug}</option>`).join('')}`
    if(state.currentSlug) sel.value = state.currentSlug
  }
  updatePreview()
}

function renderMD(md:string):string {
  return md.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/^### (.+)$/gm,'<h3>$1</h3>').replace(/^## (.+)$/gm,'<h2>$1</h2>').replace(/^# (.+)$/gm,'<h1>$1</h1>')
    .replace(/\*\*\*(.+?)\*\*\*/g,'<strong><em>$1</em></strong>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>')
    .replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\[([^\]]+)\]\(([^)]+)\)/g,'<a href="$2" target="_blank">$1</a>')
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g,'<img src="$2" alt="$1">').replace(/^&gt; (.+)$/gm,'<blockquote>$1</blockquote>')
    .replace(/^---$/gm,'<hr>').replace(/\n\n/g,'</p><p>').replace(/\n/g,'<br>')
}

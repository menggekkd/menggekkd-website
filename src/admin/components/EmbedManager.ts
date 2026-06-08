/**
 * EmbedManager — CRUD for embedded media (modal-based editing)
 * v2: bilingual tabs, width×height → aspect ratio, type-aware external URL
 */
import { embeds as builtInEmbeds } from '../../data/embeds.ts'
import type { EmbedItem, EmbedType } from '../../data/embeds.ts'
import { getAdminEmbeds, saveAdminEmbeds, downloadAsJSON } from '../data/bridge.ts'
import { showToast } from './Toast.ts'
import { getLang } from '../../data/i18n.ts'
import { getSafeEmbedUrl } from '../../utils/embedUrl.ts'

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
            <td><code style="font-size:0.7rem">${esc(e.id)}</code></td>
            <td><span style="font-size:0.68rem;color:var(--a-accent);font-weight:600;text-transform:uppercase">${e.type}</span></td>
            <td>${esc(typeof e.title==='string'?e.title:e.title.en)}</td>
            <td><code style="font-size:0.68rem">${esc(e.iframeUrl.slice(0,50))}${e.iframeUrl.length>50?'...':''}</code></td>
            <td>
              <button class="admin-btn admin-btn-secondary admin-btn-xs em-edit-btn" data-id="${esc(e.id)}"><i class="fa-solid fa-pen"></i></button>
              <button class="admin-btn admin-btn-danger admin-btn-xs em-del-btn" data-id="${esc(e.id)}"><i class="fa-solid fa-trash"></i></button>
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
    const tEn = typeof d.title==='string'?d.title:(d.title?.en??'')
    const tZh = typeof d.title==='string'?d.title:(d.title?.zh??'')
    const isGeneric = d.type === 'generic'
    const lang = getLang()

    // Compute width/height from aspect ratio
    const defaultW = 1280
    const w = Math.round(defaultW)
    const h = Math.round(defaultW / d.aspectRatio)

    mc.innerHTML = `
      <div class="admin-modal-overlay" id="em-overlay">
        <div class="admin-modal admin-modal-wide" style="max-width:960px">
          <div class="admin-modal-header"><h3>${existing?(lang==='zh'?'编辑嵌入':'Edit Embed'):(lang==='zh'?'新建嵌入':'New Embed')}</h3><button class="admin-modal-close" id="em-close"><i class="fa-solid fa-xmark"></i></button></div>
          <div class="admin-modal-body" style="display:flex;gap:20px">
            <!-- Left: form -->
            <div style="flex:1;min-width:0">
            <!-- Language tabs -->
            <div style="display:flex;gap:4px;margin-bottom:8px">
              <button class="admin-btn admin-btn-sm admin-btn-secondary em-lang-tab active" data-lang="en">EN</button>
              <button class="admin-btn admin-btn-sm admin-btn-secondary em-lang-tab" data-lang="zh">中文</button>
            </div>
            <!-- EN panel -->
            <div class="em-lang-panel" data-lang="en">
              <div class="admin-modal-grid">
                <div class="admin-input-group"><label>Title (EN)</label><input class="admin-input" id="em-tEn" value="${esc(tEn)}" /></div>
              </div>
            </div>
            <!-- ZH panel -->
            <div class="em-lang-panel" data-lang="zh" style="display:none">
              <div class="admin-modal-grid">
                <div class="admin-input-group"><label>标题 (中文)</label><input class="admin-input" id="em-tZh" value="${esc(tZh)}" /></div>
              </div>
            </div>
            <!-- Shared fields -->
            <div class="admin-modal-grid">
              <div class="admin-input-group"><label>ID</label><input class="admin-input" id="em-id" value="${esc(d.id)}" /></div>
              <div class="admin-input-group"><label>Type</label><select class="admin-input" id="em-type">${TYPES.map(t=>`<option ${d.type===t?'selected':''}>${t}</option>`).join('')}</select></div>
              <div class="admin-input-group"><label>Iframe URL</label><input class="admin-input" id="em-iframe" value="${esc(d.iframeUrl)}" /></div>
              <div class="admin-input-group"><label>External URL</label><input class="admin-input" id="em-ext" value="${esc(d.externalUrl||'')}" ${isGeneric?'':'readonly style="opacity:0.55"'} /></div>
              <div class="admin-input-group"><label>Width</label><input type="number" class="admin-input" id="em-w" value="${w}" /></div>
              <div class="admin-input-group"><label>Height</label><input type="number" class="admin-input" id="em-h" value="${h}" /></div>
              <div class="admin-input-group"><label>Aspect Ratio <span style="font-size:0.7rem;color:var(--a-text-3)" id="em-ar-display">${d.aspectRatio.toFixed(2)}</span></label><input type="hidden" id="em-ratio" value="${d.aspectRatio}" /></div>
            </div>
            </div>
            <!-- Right: preview -->
            <div style="flex:0 0 300px;display:flex;flex-direction:column;gap:12px">
              <div style="font-size:0.72rem;font-weight:700;color:var(--a-text-3);text-transform:uppercase;letter-spacing:0.06em">Preview</div>
              <div id="em-preview" style="flex:1;border-radius:var(--a-radius);overflow:hidden;background:var(--a-glass);min-height:200px;display:flex;align-items:center;justify-content:center">
                <span style="color:var(--a-text-3);font-size:0.8rem">Enter iframe URL to preview</span>
              </div>
            </div>
          </div>
          <div class="admin-modal-actions">
            <button class="admin-btn admin-btn-secondary" id="em-cancel">Cancel</button>
            <button class="admin-btn admin-btn-primary" id="em-save"><i class="fa-solid fa-floppy-disk"></i> Save</button>
          </div>
        </div>
      </div>`

    // ── Language tab switching ──────────────────────────────────────────
    mc.querySelectorAll('.em-lang-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        mc.querySelectorAll('.em-lang-tab').forEach(b => b.classList.remove('active'))
        btn.classList.add('active')
        const targetLang = btn.getAttribute('data-lang')
        mc.querySelectorAll('.em-lang-panel').forEach(p => {
          (p as HTMLElement).style.display = p.getAttribute('data-lang') === targetLang ? '' : 'none'
        })
      })
    })

    // ── Width/Height → auto-calculate Aspect Ratio ─────────────────────
    const wEl = document.getElementById('em-w') as HTMLInputElement
    const hEl = document.getElementById('em-h') as HTMLInputElement
    const ratioEl = document.getElementById('em-ratio') as HTMLInputElement
    const arDisplay = document.getElementById('em-ar-display')!
    function updateAR(): void {
      const wv = parseFloat(wEl.value) || 0
      const hv = parseFloat(hEl.value) || 0
      const ar = hv > 0 ? wv / hv : 0
      ratioEl.value = String(ar)
      arDisplay.textContent = ar > 0 ? ar.toFixed(2) : '?'
    }
    wEl.addEventListener('input', updateAR)
    hEl.addEventListener('input', updateAR)

    // ── Type change → update External URL readonly + auto-generate ─────
    const typeEl = document.getElementById('em-type') as HTMLSelectElement
    const extEl = document.getElementById('em-ext') as HTMLInputElement
    const iframeEl = document.getElementById('em-iframe') as HTMLInputElement

    function updateExternal(): void {
      const t = typeEl.value as EmbedType
      if (t === 'generic') {
        extEl.readOnly = false; extEl.style.opacity = '1'
      } else {
        extEl.readOnly = true; extEl.style.opacity = '0.55'
        // Auto-generate from iframe URL
        const iframe = iframeEl.value
        if (t === 'youtube') {
          const m = iframe.match(/(?:embed\/|watch\?v=)([a-zA-Z0-9_-]+)/)
          if (m) extEl.value = `https://youtu.be/${m[1]}`
        } else if (t === 'bilibili') {
          const m = iframe.match(/bvid=([a-zA-Z0-9]+)/) || iframe.match(/\/video\/(BV[a-zA-Z0-9]+)/)
          if (m) extEl.value = `https://www.bilibili.com/video/${m[1]}/`
        } else if (t === 'sketchfab') {
          const m = iframe.match(/(?:models\/|embed\/)([a-f0-9]{32})/)
          if (m) extEl.value = `https://sketchfab.com/3d-models/${m[1]}`
        }
      }
    }
    typeEl.addEventListener('change', updateExternal)
    iframeEl.addEventListener('input', updateExternal)
    // Initial auto-generate on edit
    if (!existing?.externalUrl) updateExternal()

    // ── Live preview update ──
    const previewEl = document.getElementById('em-preview')!
    function refreshPreview(): void {
      const v = iframeEl.value.trim()
      const ar = parseFloat(ratioEl.value) || 16/9
      previewEl.innerHTML = ''
      const safeUrl = getSafeEmbedUrl(typeEl.value as EmbedType, v)
      if (safeUrl) {
        const iframe = document.createElement('iframe')
        iframe.src = safeUrl
        iframe.style.width = '100%'
        iframe.style.aspectRatio = String(ar)
        iframe.style.border = 'none'
        iframe.loading = 'lazy'
        iframe.setAttribute('allowfullscreen', '')
        previewEl.appendChild(iframe)
        return
      }
      const message = document.createElement('span')
      message.style.color = 'var(--a-text-3)'
      message.style.fontSize = '0.8rem'
      message.textContent = v ? 'Enter a supported iframe URL' : 'Enter iframe URL to preview'
      previewEl.appendChild(message)
    }
    iframeEl.addEventListener('input', refreshPreview)
    wEl.addEventListener('input', refreshPreview)
    hEl.addEventListener('input', refreshPreview)
    typeEl.addEventListener('change', refreshPreview)
    refreshPreview()

    // ── Close / Save ───────────────────────────────────────────────────
    const close = () => { mc.innerHTML = '' }
    document.getElementById('em-close')?.addEventListener('click', close)
    document.getElementById('em-cancel')?.addEventListener('click', close)
    document.getElementById('em-overlay')?.addEventListener('click', e => { if(e.target===e.currentTarget) close() })
    document.getElementById('em-save')?.addEventListener('click', async () => {
      updateAR()
      const iframeUrl = getSafeEmbedUrl(typeEl.value as EmbedType, iframeEl.value)
      if (!iframeUrl) {
        showToast('Unsupported iframe URL', 'error')
        return
      }
      const updated: EmbedItem = {
        id:(document.getElementById('em-id') as HTMLInputElement).value,
        type:typeEl.value as EmbedType,
        iframeUrl,
        externalUrl:extEl.value||undefined,
        title:{en:(document.getElementById('em-tEn') as HTMLInputElement).value,zh:(document.getElementById('em-tZh') as HTMLInputElement).value},
        aspectRatio:parseFloat(ratioEl.value)||16/9,
      }
      const all = getAdminEmbeds().length>0?getAdminEmbeds():[...builtInEmbeds]
      const idx = all.findIndex(e=>e.id===updated.id)
      if(idx>=0) all[idx]=updated; else all.unshift(updated)
      await saveAdminEmbeds(all); showToast('Embed saved','success'); close(); refreshTable()
    })
  }

  document.getElementById('em-export-btn')?.addEventListener('click', ()=>{
    downloadAsJSON(getAdminEmbeds().length>0?getAdminEmbeds():builtInEmbeds,'embeds-export.json'); showToast('Exported','success')
  })
  document.getElementById('em-new-btn')?.addEventListener('click', ()=>openModal())
  refreshTable()
}
function esc(s:string):string{ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;') }

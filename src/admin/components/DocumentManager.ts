/**
 * DocumentManager — Create & manage documents with bilingual editing
 * ─────────────────────────────────────────────────────────────────────────────
 * Features:
 *   • EN / 中文 tabs with proper active highlighting
 *   • 双语对照 (bilingual side-by-side) toggle
 *   • Markdown editor + live preview
 *   • Slug → docs.menggekkd.me/xxx URL generation
 */
import { getAdminDocuments, saveAdminDocument, deleteAdminDocument, downloadDocAsMarkdown } from '../data/bridge.ts'
import type { AdminDocument } from '../data/bridge.ts'
import type { IDocumentMeta } from '../../data/document.ts'
import { showToast } from './Toast.ts'

function renderMD(md: string): string {
  return md.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>').replace(/^## (.+)$/gm, '<h2>$1</h2>').replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>')
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">')
    .replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>').replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>')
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
      ${docs.length === 0 ? `
        <div class="admin-empty-state">
          <i class="fa-solid fa-file-circle-plus"></i>
          <h3>No documents yet</h3>
          <p>Create your first document — it will be published at <code>docs.menggekkd.me/your-slug</code></p>
          <button class="admin-btn admin-btn-primary" id="doc-empty-btn">
            <i class="fa-solid fa-plus"></i> Create First Document
          </button>
        </div>` : `
        <div class="admin-table-wrap"><table class="admin-table">
          <thead><tr><th>Slug</th><th>Title</th><th>Created</th><th>Updated</th><th></th></tr></thead>
          <tbody>${docs.map(d => `
            <tr>
              <td><code>${d.slug}</code></td>
              <td>${esc(typeof d.meta.title === 'string' ? d.meta.title : d.meta.title.en)}</td>
              <td class="col-mono">${new Date(d.createdAt).toLocaleDateString()}</td>
              <td class="col-mono">${new Date(d.updatedAt).toLocaleDateString()}</td>
              <td>
                <button class="admin-btn admin-btn-secondary admin-btn-xs doc-edit-btn" data-slug="${d.slug}" title="Edit"><i class="fa-solid fa-pen"></i></button>
                <button class="admin-btn admin-btn-secondary admin-btn-xs doc-view-btn" data-slug="${d.slug}" title="View on docs site"><i class="fa-solid fa-arrow-up-right-from-square"></i></button>
                <button class="admin-btn admin-btn-secondary admin-btn-xs doc-export-btn" data-slug="${d.slug}" title="Export .md"><i class="fa-solid fa-download"></i></button>
                <button class="admin-btn admin-btn-danger admin-btn-xs doc-del-btn" data-slug="${d.slug}" title="Delete"><i class="fa-solid fa-trash"></i></button>
              </td>
            </tr>`).join('')}
          </tbody>
        </table></div>`}
    </div>
    <div id="doc-editor-container"></div>`

  bindDocListButtons(container)
}

function bindDocListButtons(container: HTMLElement): void {
  document.querySelectorAll('.doc-edit-btn').forEach(b => b.addEventListener('click', () => openEditor(container, b.getAttribute('data-slug')!)))
  document.querySelectorAll('.doc-view-btn').forEach(b => b.addEventListener('click', () => {
    const slug = b.getAttribute('data-slug')!
    window.open(`https://docs.menggekkd.me/${slug}`, '_blank')
  }))
  document.querySelectorAll('.doc-export-btn').forEach(b => b.addEventListener('click', () => {
    const slug = b.getAttribute('data-slug')!
    const doc = getAdminDocuments().find(d => d.slug === slug)
    if (doc) { downloadDocAsMarkdown(doc); showToast(`Exported ${slug}.md`, 'success') }
  }))
  document.querySelectorAll('.doc-del-btn').forEach(b => b.addEventListener('click', async () => {
    const slug = b.getAttribute('data-slug')!
    if (!confirm(`Delete "${slug}"? This cannot be undone.`)) return
    await deleteAdminDocument(slug)
    showToast('Deleted', 'success')
    renderDocumentManager(container)
  }))
  document.getElementById('doc-new-btn')?.addEventListener('click', () => openEditor(container))
  document.getElementById('doc-empty-btn')?.addEventListener('click', () => openEditor(container))
}

// ══════════════════════════════════════════════════════════════════════════════
// Editor Modal
// ══════════════════════════════════════════════════════════════════════════════

function openEditor(container: HTMLElement, editSlug?: string): void {
  const ec = document.getElementById('doc-editor-container')!
  const existing = editSlug ? getAdminDocuments().find(d => d.slug === editSlug) : null
  const now = new Date().toISOString().slice(0, 10)

  const meta = existing?.meta || {
    title: { en: '', zh: '' },
    summary: { en: '', zh: '' },
    date: now,
    dateLabel: { en: 'Last updated', zh: '最后更新' },
    dateDisplay: {
      en: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
      zh: new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }),
    },
    badges: [], items: [],
  }

  const tEn = typeof meta.title === 'string' ? meta.title : (meta.title?.en ?? '')
  const tZh = typeof meta.title === 'string' ? meta.title : (meta.title?.zh ?? '')
  const sEn = meta.summary ? (typeof meta.summary === 'string' ? meta.summary : meta.summary.en) : ''
  const sZh = meta.summary ? (typeof meta.summary === 'string' ? meta.summary : meta.summary.zh) : ''
  const ebEn = meta.eyebrow ? (typeof meta.eyebrow === 'string' ? meta.eyebrow : meta.eyebrow.en) : ''
  const ebZh = meta.eyebrow ? (typeof meta.eyebrow === 'string' ? meta.eyebrow : meta.eyebrow.zh) : ''
  const dlEn = meta.dateLabel ? (typeof meta.dateLabel === 'string' ? meta.dateLabel : meta.dateLabel.en) : 'Last updated'
  const dlZh = meta.dateLabel ? (typeof meta.dateLabel === 'string' ? meta.dateLabel : meta.dateLabel.zh) : '最后更新'
  const ddEn = meta.dateDisplay ? (typeof meta.dateDisplay === 'string' ? meta.dateDisplay : meta.dateDisplay.en) : ''
  const ddZh = meta.dateDisplay ? (typeof meta.dateDisplay === 'string' ? meta.dateDisplay : meta.dateDisplay.zh) : ''
  const badges = (meta.badges || []).join(', ')
  const raw = existing?.rawContent || { en: '', zh: '' }
  const visibility: string = existing?.visibility || 'public'
  const section: string = existing?.section || 'docs'
  const seoData = existing?.seo || { enabled: true, title: { en: '', zh: '' }, description: { en: '', zh: '' } }

  let curLang: 'en' | 'zh' = 'en'
  let sideBySide = false

  ec.innerHTML = `
    <div class="admin-modal-overlay" id="doc-overlay">
      <div class="admin-modal admin-modal-wide" style="max-width:1050px">
        <div class="admin-modal-header">
          <h3>${existing ? 'Edit Document' : 'Create Document'}</h3>
          <button class="admin-modal-close" id="doc-close"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="admin-modal-body" style="display:flex;gap:20px">
          <!-- Left: form -->
          <div style="flex:1;min-width:0">
            <!-- Language tabs -->
            <div style="display:flex;gap:4px;margin-bottom:8px;align-items:center">
              <button class="admin-btn admin-btn-sm admin-btn-secondary doc-lang-tab active" data-lang="en">EN</button>
              <button class="admin-btn admin-btn-sm admin-btn-secondary doc-lang-tab" data-lang="zh">中文</button>
              <div style="flex:1"></div>
              <button class="admin-btn admin-btn-sm admin-btn-secondary" id="doc-bilingual-btn" title="Toggle bilingual side-by-side">
                <i class="fa-solid fa-columns"></i> 双语对照
              </button>
            </div>

            <!-- EN panel -->
            <div class="doc-lang-panel" data-lang="en">
              <div class="admin-modal-grid">
                <div class="admin-input-group"><label>Title (EN)</label><input class="admin-input" id="doc-tEn" value="${esc(tEn)}" /></div>
                <div class="admin-input-group"><label>Eyebrow (EN)</label><input class="admin-input" id="doc-ebEn" value="${esc(ebEn)}" placeholder="Optional pre-title" /></div>
              </div>
              <div class="admin-input-group"><label>Summary (EN)</label><textarea class="admin-input" id="doc-sEn" rows="1">${esc(sEn)}</textarea></div>
              <div class="admin-input-group"><label>Date Label (EN)</label><input class="admin-input" id="doc-dlEn" value="${esc(dlEn)}" /></div>
              <div class="admin-input-group"><label>Date Display (EN)</label><input class="admin-input" id="doc-ddEn" value="${esc(ddEn)}" placeholder="e.g. May 21, 2026" /></div>
            </div>

            <!-- ZH panel -->
            <div class="doc-lang-panel" data-lang="zh" style="display:none">
              <div class="admin-modal-grid">
                <div class="admin-input-group"><label>标题 (中文)</label><input class="admin-input" id="doc-tZh" value="${esc(tZh)}" /></div>
                <div class="admin-input-group"><label>眉题 (中文)</label><input class="admin-input" id="doc-ebZh" value="${esc(ebZh)}" placeholder="可选前置标题" /></div>
              </div>
              <div class="admin-input-group"><label>摘要 (中文)</label><textarea class="admin-input" id="doc-sZh" rows="1">${esc(sZh)}</textarea></div>
              <div class="admin-input-group"><label>日期标签 (中文)</label><input class="admin-input" id="doc-dlZh" value="${esc(dlZh)}" /></div>
              <div class="admin-input-group"><label>日期显示 (中文)</label><input class="admin-input" id="doc-ddZh" value="${esc(ddZh)}" placeholder="如：2026年5月21日" /></div>
            </div>

            <!-- Shared fields -->
            <div class="admin-modal-grid" style="margin-top:12px">
              <div class="admin-input-group"><label>Slug *</label><input class="admin-input" id="doc-slug" value="${existing?.slug || ''}" placeholder="my-document" ${existing ? 'readonly' : ''} />
                <span style="font-size:0.68rem;color:var(--a-text-3)">URL: <b id="doc-slug-prev">docs.menggekkd.me/${existing?.slug || '...'}</b></span></div>
              <div class="admin-input-group"><label>Date</label><input type="date" class="admin-input" id="doc-date" value="${meta.date || now}" /></div>
              <div class="admin-input-group"><label>Section</label><select class="admin-input" id="doc-section">
                <option value="docs" ${section === 'docs' ? 'selected' : ''}>📄 Docs — Technical documentation</option>
                <option value="blog" ${section === 'blog' ? 'selected' : ''}>📝 Blog — Articles & devlog</option>
                <option value="wiki" ${section === 'wiki' ? 'selected' : ''}>📚 Wiki — Lore & worldbuilding</option>
                <option value="lab" ${section === 'lab' ? 'selected' : ''}>🧪 Lab — Experiments</option>
                <option value="projects" ${section === 'projects' ? 'selected' : ''}>📦 Projects — Portfolio pieces</option>
              </select></div>
              <div class="admin-input-group"><label>Visibility</label><select class="admin-input" id="doc-visibility">
                <option value="public" ${visibility === 'public' ? 'selected' : ''}>🌐 Public — everyone can see</option>
                <option value="unlisted" ${visibility === 'unlisted' ? 'selected' : ''}>🔗 Unlisted — link only</option>
                <option value="private" ${visibility === 'private' ? 'selected' : ''}>🔒 Private — login required</option>
              </select></div>
              <div class="admin-input-group"><label>Badges (comma)</label><input class="admin-input" id="doc-badges" value="${esc(badges)}" placeholder="e.g. Internal, Draft" /></div>
            </div>

            <!-- SEO Section -->
            <div style="margin-top:12px;padding:12px;background:var(--a-glass);border-radius:var(--a-radius)">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
                <span style="font-size:0.72rem;font-weight:700;color:var(--a-text-3);text-transform:uppercase;letter-spacing:0.06em">SEO Settings</span>
                <div class="admin-checkbox" style="cursor:pointer" id="doc-seo-enabled-wrap">
                  <div class="admin-table-check${seoData.enabled !== false ? ' checked' : ''}" id="doc-seo-enabled"><i class="fa-solid fa-circle-check"></i></div>
                  <label style="cursor:pointer;font-size:0.78rem">Enable SEO indexing</label>
                </div>
              </div>
              <div id="doc-seo-fields" style="${seoData.enabled === false ? 'display:none' : ''}">
                <div class="admin-modal-grid">
                  <div class="admin-input-group"><label>SEO Title (EN)</label><input class="admin-input" id="doc-seo-title-en" value="${esc(seoData.title?.en || '')}" placeholder="Custom &lt;title&gt; for search engines" /></div>
                  <div class="admin-input-group"><label>SEO Title (ZH)</label><input class="admin-input" id="doc-seo-title-zh" value="${esc(seoData.title?.zh || '')}" placeholder="搜索引擎标题" /></div>
                </div>
                <div class="admin-input-group"><label>SEO Description (EN)</label><textarea class="admin-input" id="doc-seo-desc-en" rows="1" placeholder="Meta description for search results">${esc(seoData.description?.en || '')}</textarea></div>
                <div class="admin-input-group"><label>SEO Description (ZH)</label><textarea class="admin-input" id="doc-seo-desc-zh" rows="1" placeholder="搜索引擎摘要描述">${esc(seoData.description?.zh || '')}</textarea></div>
                <!-- SEO Preview -->
                <div id="doc-seo-preview" style="margin-top:8px;padding:10px;background:var(--a-bg);border-radius:6px;font-family:Arial,sans-serif">
                  <div style="font-size:0.68rem;color:var(--a-text-3);margin-bottom:4px">🔍 SEO Preview</div>
                  <div style="font-size:0.88rem;color:#1a0dab;font-weight:600;margin-bottom:2px" id="doc-seo-preview-title">${esc(seoData.title?.en || tEn || existing?.slug || 'Document Title')}</div>
                  <div style="font-size:0.76rem;color:#006621" id="doc-seo-preview-url">docs.menggekkd.me/${existing?.slug || 'your-slug'}</div>
                  <div style="font-size:0.74rem;color:#545454;line-height:1.4" id="doc-seo-preview-desc">${esc(seoData.description?.en || sEn || '')}</div>
                </div>
              </div>
            </div>

            <!-- Markdown Editor + Preview -->
            <div class="admin-editor-wrap" id="doc-editor-wrap" style="min-height:350px;margin-top:12px">
              <div class="admin-editor-pane" id="doc-editor-pane-en">
                <div class="admin-editor-pane-header">Editor (EN)</div>
                <textarea class="admin-editor-textarea" id="doc-md-en"></textarea>
              </div>
              <div class="admin-editor-pane" id="doc-editor-pane-zh" style="display:none">
                <div class="admin-editor-pane-header">Editor (中文)</div>
                <textarea class="admin-editor-textarea" id="doc-md-zh"></textarea>
              </div>
              <div class="admin-editor-pane" id="doc-preview-pane-en">
                <div class="admin-editor-pane-header">Preview (EN)</div>
                <div class="admin-editor-preview" id="doc-prev-en"></div>
              </div>
              <div class="admin-editor-pane" id="doc-preview-pane-zh" style="display:none">
                <div class="admin-editor-pane-header">Preview (中文)</div>
                <div class="admin-editor-preview" id="doc-prev-zh"></div>
              </div>
            </div>
          </div>
        </div>
        <div class="admin-modal-actions">
          <button class="admin-btn admin-btn-secondary" id="doc-cancel">Cancel</button>
          <button class="admin-btn admin-btn-primary" id="doc-save"><i class="fa-solid fa-floppy-disk"></i> Save & Publish</button>
        </div>
      </div>
    </div>`

  // ── Editor references ──────────────────────────────────────────────────
  const edEn = document.getElementById('doc-md-en') as HTMLTextAreaElement
  const edZh = document.getElementById('doc-md-zh') as HTMLTextAreaElement
  const prevEn = document.getElementById('doc-prev-en')!
  const prevZh = document.getElementById('doc-prev-zh')!
  edEn.value = raw.en; prevEn.innerHTML = '<p>' + renderMD(raw.en) + '</p>'
  edZh.value = raw.zh; prevZh.innerHTML = '<p>' + renderMD(raw.zh) + '</p>'

  edEn.addEventListener('input', () => { raw.en = edEn.value; prevEn.innerHTML = '<p>' + renderMD(edEn.value) + '</p>' })
  edZh.addEventListener('input', () => { raw.zh = edZh.value; prevZh.innerHTML = '<p>' + renderMD(edZh.value) + '</p>' })

  // ── Language tab switching ─────────────────────────────────────────────
  const langTabs = ec.querySelectorAll('.doc-lang-tab')
  const langPanels = ec.querySelectorAll('.doc-lang-panel')
  const editorPaneEn = document.getElementById('doc-editor-pane-en')!
  const editorPaneZh = document.getElementById('doc-editor-pane-zh')!
  const previewPaneEn = document.getElementById('doc-preview-pane-en')!
  const previewPaneZh = document.getElementById('doc-preview-pane-zh')!

  function applyLangView(): void {
    langTabs.forEach(b => {
      const isActive = b.getAttribute('data-lang') === curLang
      b.classList.toggle('active', isActive)
    })
    langPanels.forEach(p => {
      (p as HTMLElement).style.display = p.getAttribute('data-lang') === curLang ? '' : 'none'
    })

    if (sideBySide) {
      // Show all 4 panes (2 editors + 2 previews)
      editorPaneEn.style.display = ''
      editorPaneZh.style.display = ''
      previewPaneEn.style.display = ''
      previewPaneZh.style.display = ''
      const wrap = document.getElementById('doc-editor-wrap')!
      wrap.style.gridTemplateColumns = '1fr 1fr'
      wrap.style.gridTemplateRows = '1fr 1fr'
    } else {
      // Show only current language
      editorPaneEn.style.display = curLang === 'en' ? '' : 'none'
      editorPaneZh.style.display = curLang === 'zh' ? '' : 'none'
      previewPaneEn.style.display = curLang === 'en' ? '' : 'none'
      previewPaneZh.style.display = curLang === 'zh' ? '' : 'none'
      const wrap = document.getElementById('doc-editor-wrap')!
      wrap.style.gridTemplateColumns = '1fr 1fr'
      wrap.style.gridTemplateRows = '1fr'
    }
  }

  langTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      curLang = (btn.getAttribute('data-lang') as 'en' | 'zh') || 'en'
      applyLangView()
    })
  })

  // ── Bilingual toggle ───────────────────────────────────────────────────
  const bilingualBtn = document.getElementById('doc-bilingual-btn')!
  bilingualBtn.addEventListener('click', () => {
    sideBySide = !sideBySide
    bilingualBtn.classList.toggle('active', sideBySide)
    applyLangView()
  })

  applyLangView()

  // ── Slug live preview ──────────────────────────────────────────────────
  if (!existing) {
    document.getElementById('doc-slug')?.addEventListener('input', e => {
      const sp = document.getElementById('doc-slug-prev')
      if (sp) sp.textContent = 'docs.menggekkd.me/' + ((e.target as HTMLInputElement).value || '...')
    })
  }

  // ── Close handlers ─────────────────────────────────────────────────────
  const close = () => { ec.innerHTML = '' }
  document.getElementById('doc-close')?.addEventListener('click', close)
  document.getElementById('doc-cancel')?.addEventListener('click', close)
  document.getElementById('doc-overlay')?.addEventListener('click', e => { if (e.target === e.currentTarget) close() })

  // ── SEO toggle ─────────────────────────────────────────────────────────
  const seoCheckWrap = document.getElementById('doc-seo-enabled-wrap')!
  const seoCheck = document.getElementById('doc-seo-enabled')!
  const seoFields = document.getElementById('doc-seo-fields')!
  seoCheckWrap.addEventListener('click', () => {
    seoCheck.classList.toggle('checked')
    seoFields.style.display = seoCheck.classList.contains('checked') ? '' : 'none'
    updateSeoPreview()
  })

  // ── SEO live preview ───────────────────────────────────────────────────
  function updateSeoPreview(): void {
    const tEn = (document.getElementById('doc-tEn') as HTMLInputElement)?.value
    const sEn = (document.getElementById('doc-sEn') as HTMLTextAreaElement)?.value
    const seoTen = (document.getElementById('doc-seo-title-en') as HTMLInputElement)?.value
    const seoDen = (document.getElementById('doc-seo-desc-en') as HTMLTextAreaElement)?.value
    const slugEl = document.getElementById('doc-slug') as HTMLInputElement
    const slug = slugEl?.value || 'your-slug'

    const titleEl = document.getElementById('doc-seo-preview-title')
    const descEl = document.getElementById('doc-seo-preview-desc')
    const urlEl = document.getElementById('doc-seo-preview-url')
    if (titleEl) titleEl.textContent = seoTen || tEn || 'Document Title'
    if (descEl) descEl.textContent = seoDen || sEn || ''
    if (urlEl) urlEl.textContent = `docs.menggekkd.me/${slug}`
  }
  ;['doc-tEn', 'doc-sEn', 'doc-seo-title-en', 'doc-seo-desc-en', 'doc-slug'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', updateSeoPreview)
  })

  // ── Save ───────────────────────────────────────────────────────────────
  document.getElementById('doc-save')?.addEventListener('click', async () => {
    try {
      // Capture latest editor content before reading (belt-and-suspenders)
      raw.en = edEn.value
      raw.zh = edZh.value

      const slug = (document.getElementById('doc-slug') as HTMLInputElement).value.trim()
      if (!slug) { showToast('Slug is required', 'error'); return }
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      showToast('Slug: lowercase letters, digits, hyphens only (e.g. my-document)', 'error')
      return
    }

    const metaData: IDocumentMeta = {
      title: {
        en: (document.getElementById('doc-tEn') as HTMLInputElement).value || slug,
        zh: (document.getElementById('doc-tZh') as HTMLInputElement).value || slug,
      },
      summary: {
        en: (document.getElementById('doc-sEn') as HTMLTextAreaElement).value,
        zh: (document.getElementById('doc-sZh') as HTMLTextAreaElement).value,
      },
      date: (document.getElementById('doc-date') as HTMLInputElement).value,
      dateLabel: {
        en: (document.getElementById('doc-dlEn') as HTMLInputElement).value,
        zh: (document.getElementById('doc-dlZh') as HTMLInputElement).value,
      },
      dateDisplay: {
        en: (document.getElementById('doc-ddEn') as HTMLInputElement).value,
        zh: (document.getElementById('doc-ddZh') as HTMLInputElement).value,
      },
      eyebrow: {
        en: (document.getElementById('doc-ebEn') as HTMLInputElement).value,
        zh: (document.getElementById('doc-ebZh') as HTMLInputElement).value,
      },
      badges: (document.getElementById('doc-badges') as HTMLInputElement).value.split(',').map(s => s.trim()).filter(Boolean),
      items: meta.items || [],
    }

    const seoEnabled = document.getElementById('doc-seo-enabled')!.classList.contains('checked')
    const seoTitleEn = (document.getElementById('doc-seo-title-en') as HTMLInputElement)?.value || ''
    const seoTitleZh = (document.getElementById('doc-seo-title-zh') as HTMLInputElement)?.value || ''
    const seoDescEn = (document.getElementById('doc-seo-desc-en') as HTMLTextAreaElement)?.value || ''
    const seoDescZh = (document.getElementById('doc-seo-desc-zh') as HTMLTextAreaElement)?.value || ''
    const sectionVal = (document.getElementById('doc-section') as HTMLSelectElement)?.value || 'docs'
    const visibility = (document.getElementById('doc-visibility') as HTMLSelectElement)?.value || 'public'

    const doc: AdminDocument = {
      slug,
      meta: metaData,
      rawContent: { en: raw.en, zh: raw.zh },
      section: sectionVal as AdminDocument['section'],
      visibility: visibility as AdminDocument['visibility'],
      folders: existing?.folders || [],
      seo: {
        enabled: seoEnabled,
        title: { en: seoTitleEn, zh: seoTitleZh },
        description: { en: seoDescEn, zh: seoDescZh },
      },
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    await saveAdminDocument(doc)
    showToast(`Document "${slug}" saved! Published at docs.menggekkd.me/${slug}`, 'success')
    close()
    renderDocumentManager(container)
    } catch (err) {
      console.error('[DocManager] Save failed:', err)
      showToast('Save failed — please try again', 'error')
    }
  })
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

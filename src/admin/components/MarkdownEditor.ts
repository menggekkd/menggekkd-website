/**
 * MarkdownEditor — Split-pane Markdown editor with live preview
 */

import { getLocalContent, saveLocalContent, deleteLocalContent } from '../utils/api.ts'
import type { ContentRecord } from '../utils/api.ts'
import { showToast } from './Toast.ts'

interface EditorState {
  currentSlug: string | null
  isDirty: boolean
}

const state: EditorState = { currentSlug: null, isDirty: false }

export async function renderMarkdownEditor(container: HTMLElement): Promise<void> {
  const contentItems = getLocalContent()

  container.innerHTML = `
    <div class="admin-card">
      <div class="admin-card-header">
        <h3>Markdown Editor</h3>
        <div class="admin-toolbar">
          <select id="md-content-select" class="admin-search-input" style="min-width:180px">
            <option value="">— New Document —</option>
            ${contentItems.map(c => `<option value="${c.slug}">${c.title || c.slug}</option>`).join('')}
          </select>
          <button class="admin-btn admin-btn-secondary admin-btn-sm" id="md-new-btn">
            <i class="fa-solid fa-plus"></i> New
          </button>
          <button class="admin-btn admin-btn-primary admin-btn-sm" id="md-save-btn">
            <i class="fa-solid fa-floppy-disk"></i> Save
          </button>
          <button class="admin-btn admin-btn-danger admin-btn-sm" id="md-delete-btn" style="display:none">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </div>

      <div class="admin-input-group" id="md-meta-fields" style="display:none; margin-bottom:12px">
        <label>Slug (URL path)</label>
        <input type="text" id="md-slug-input" class="admin-search-input" placeholder="e.g. my-page" style="width:100%" />
        <label style="margin-top:8px">Title</label>
        <input type="text" id="md-title-input" class="admin-search-input" placeholder="Page title" style="width:100%" />
      </div>

      <div class="admin-editor-wrap">
        <div class="admin-editor-pane">
          <div class="admin-editor-pane-header">Editor</div>
          <textarea class="admin-editor-textarea" id="md-editor" placeholder="Write Markdown here..."></textarea>
        </div>
        <div class="admin-editor-pane">
          <div class="admin-editor-pane-header">Preview</div>
          <div class="admin-editor-preview" id="md-preview"></div>
        </div>
      </div>
    </div>
  `

  const selectEl = document.getElementById('md-content-select') as HTMLSelectElement
  const editorEl = document.getElementById('md-editor') as HTMLTextAreaElement
  const previewEl = document.getElementById('md-preview')!
  const slugInput = document.getElementById('md-slug-input') as HTMLInputElement
  const titleInput = document.getElementById('md-title-input') as HTMLInputElement
  const metaFields = document.getElementById('md-meta-fields')!
  const saveBtn = document.getElementById('md-save-btn') as HTMLButtonElement
  const deleteBtn = document.getElementById('md-delete-btn') as HTMLButtonElement
  const newBtn = document.getElementById('md-new-btn') as HTMLButtonElement

  function updatePreview(): void {
    previewEl.innerHTML = renderMarkdown(editorEl.value)
  }

  editorEl.addEventListener('input', () => {
    state.isDirty = true
    updatePreview()
  })

  // Keyboard shortcut: Ctrl+S / Cmd+S
  editorEl.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault()
      saveDocument()
    }
  })

  selectEl.addEventListener('change', () => {
    const slug = selectEl.value
    if (!slug) {
      newDocument()
      return
    }
    loadDocument(slug)
  })

  newBtn.addEventListener('click', newDocument)
  saveBtn.addEventListener('click', saveDocument)
  deleteBtn.addEventListener('click', () => {
    if (!state.currentSlug) return
    if (!confirm(`Delete "${state.currentSlug}"?`)) return
    deleteLocalContent(state.currentSlug)
    showToast('Document deleted', 'success')
    newDocument()
    refreshSelect()
  })

  function newDocument(): void {
    state.currentSlug = null
    state.isDirty = false
    editorEl.value = ''
    slugInput.value = ''
    titleInput.value = ''
    metaFields.style.display = 'flex'
    deleteBtn.style.display = 'none'
    selectEl.value = ''
    updatePreview()
  }

  function loadDocument(slug: string): void {
    const items = getLocalContent()
    const doc = items.find(c => c.slug === slug)
    if (!doc) return
    state.currentSlug = doc.slug
    state.isDirty = false
    editorEl.value = doc.body
    slugInput.value = doc.slug
    titleInput.value = doc.title
    metaFields.style.display = 'flex'
    deleteBtn.style.display = 'inline-flex'
    updatePreview()
  }

  function saveDocument(): void {
    const slug = (slugInput.value || state.currentSlug || '').trim()
    const title = titleInput.value.trim()
    if (!slug) {
      showToast('Slug is required', 'error')
      return
    }

    const record: ContentRecord = {
      id: state.currentSlug ? getLocalContent().find(c => c.slug === state.currentSlug)?.id || crypto.randomUUID() : crypto.randomUUID(),
      slug,
      title: title || slug,
      body: editorEl.value,
      updatedAt: new Date().toISOString(),
      category: 'page',
    }

    saveLocalContent(record)
    state.currentSlug = slug
    state.isDirty = false
    deleteBtn.style.display = 'inline-flex'
    showToast(`Saved "${title || slug}"`, 'success')
    refreshSelect()
  }

  function refreshSelect(): void {
    const items = getLocalContent()
    selectEl.innerHTML = `
      <option value="">— New Document —</option>
      ${items.map(c => `<option value="${c.slug}">${c.title || c.slug}</option>`).join('')}
    `
    if (state.currentSlug) selectEl.value = state.currentSlug
  }

  // Initial preview
  updatePreview()
}

/** Simple Markdown → HTML renderer (basic subset) */
function renderMarkdown(md: string): string {
  let html = md
    // Escape HTML
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    // Headers
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    // Bold & Italic
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    // Links
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>')
    // Images
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" />')
    // Blockquotes
    .replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>')
    // Horizontal rules
    .replace(/^---$/gm, '<hr>')
    // Paragraphs (double newline)
    .replace(/\n\n/g, '</p><p>')
    // Single newline → <br>
    .replace(/\n/g, '<br>')

  // Merge adjacent blockquotes
  html = html.replace(/<\/blockquote>\s*<blockquote>/g, '<br>')

  return '<p>' + html + '</p>'
}

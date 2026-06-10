import { useEffect, useRef, useState, type KeyboardEvent, type ReactElement } from 'react'
import { deleteContent as deleteContentFromAPI, listContent, saveContent } from '../utils/api.ts'
import type { ContentRecord } from '../utils/api.ts'
import { showToast } from '../components/Toast.ts'

function renderMD(markdown: string): string {
  return markdown.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>').replace(/^## (.+)$/gm, '<h2>$1</h2>').replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>')
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">').replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>')
    .replace(/^---$/gm, '<hr>').replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>')
}

export function MarkdownEditorIsland(): ReactElement {
  const [items, setItems] = useState<ContentRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [currentSlug, setCurrentSlug] = useState<string | null>(null)
  const [slug, setSlug] = useState('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [showMeta, setShowMeta] = useState(false)
  const isDirtyRef = useRef(false)
  const slugRef = useRef(slug)
  const titleRef = useRef(title)
  const bodyRef = useRef(body)
  const currentSlugRef = useRef(currentSlug)

  useEffect(() => {
    let active = true

    async function loadContent(): Promise<void> {
      setIsLoading(true)
      try {
        const nextItems = await listContent()
        if (active) setItems(nextItems)
      } catch (error) {
        console.error('[MarkdownEditor] Load failed:', error)
        if (active) {
          setItems([])
          showToast('Failed to load content', 'error')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void loadContent()

    return () => {
      active = false
    }
  }, [])

  function setSlugValue(value: string): void {
    slugRef.current = value
    setSlug(value)
  }

  function setTitleValue(value: string): void {
    titleRef.current = value
    setTitle(value)
  }

  function setBodyValue(value: string): void {
    bodyRef.current = value
    isDirtyRef.current = true
    setBody(value)
  }

  function setCurrentSlugValue(value: string | null): void {
    currentSlugRef.current = value
    setCurrentSlug(value)
  }

  function newDocument(): void {
    setCurrentSlugValue(null)
    isDirtyRef.current = false
    setSlugValue('')
    setTitleValue('')
    bodyRef.current = ''
    setBody('')
    setShowMeta(true)
  }

  function loadDocument(nextSlug: string): void {
    const doc = items.find(content => content.slug === nextSlug)
    if (!doc) return
    setCurrentSlugValue(doc.slug)
    isDirtyRef.current = false
    setSlugValue(doc.slug)
    setTitleValue(doc.title)
    bodyRef.current = doc.body
    setBody(doc.body)
    setShowMeta(true)
  }

  async function saveDocument(): Promise<void> {
    const cleanSlug = (slugRef.current || currentSlugRef.current || '').trim()
    const cleanTitle = titleRef.current.trim()
    if (!cleanSlug) {
      showToast('Slug required', 'error')
      return
    }

    const existingId = currentSlugRef.current
      ? items.find(content => content.slug === currentSlugRef.current)?.id
      : null
    const record: ContentRecord = {
      id: existingId || crypto.randomUUID(),
      slug: cleanSlug,
      title: cleanTitle || cleanSlug,
      body: bodyRef.current,
      updatedAt: new Date().toISOString(),
      category: 'page',
    }
    try {
      const saved = await saveContent(record)
      setItems(value => {
        const withoutOldSlug = value.filter(content => content.slug !== currentSlugRef.current && content.slug !== saved.slug)
        return [saved, ...withoutOldSlug]
      })
      setCurrentSlugValue(saved.slug)
      isDirtyRef.current = false
      setShowMeta(true)
      showToast(`Saved "${saved.title || saved.slug}"`, 'success')
    } catch (error) {
      console.error('[MarkdownEditor] Save failed:', error)
      showToast('Save failed', 'error')
    }
  }

  async function deleteDocument(): Promise<void> {
    if (!currentSlugRef.current || !window.confirm(`Delete "${currentSlugRef.current}"?`)) return
    try {
      const slugToDelete = currentSlugRef.current
      await deleteContentFromAPI(slugToDelete)
      setItems(value => value.filter(content => content.slug !== slugToDelete))
      showToast('Deleted', 'success')
      newDocument()
    } catch (error) {
      console.error('[MarkdownEditor] Delete failed:', error)
      showToast('Delete failed', 'error')
    }
  }

  function selectDocument(value: string): void {
    if (!value) {
      newDocument()
      return
    }
    loadDocument(value)
  }

  function handleEditorKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    if ((event.ctrlKey || event.metaKey) && event.key === 's') {
      event.preventDefault()
      void saveDocument()
    }
  }

  return (
    <div data-react-island="markdown-editor">
      <div className="admin-card">
        <div className="admin-card-header">
          <h3><i className="fa-solid fa-file-pen" /> Markdown Editor</h3>
          <div className="admin-toolbar">
            <select
              id="md-select"
              className="admin-input"
              style={{ width: 'auto', minWidth: 180 }}
              value={currentSlug ?? ''}
              onChange={event => selectDocument(event.currentTarget.value)}
            >
              <option value="">- New Document -</option>
              {isLoading ? <option value="" disabled>Loading...</option> : null}
              {items.map(content => <option key={content.slug} value={content.slug}>{content.title || content.slug}</option>)}
            </select>
            <button className="admin-btn admin-btn-secondary admin-btn-sm" id="md-new-btn" type="button" onClick={newDocument}>
              <i className="fa-solid fa-plus" /> New
            </button>
            <button className="admin-btn admin-btn-primary admin-btn-sm" id="md-save-btn" type="button" onClick={() => void saveDocument()}>
              <i className="fa-solid fa-floppy-disk" /> Save
            </button>
            <button
              className="admin-btn admin-btn-danger admin-btn-sm"
              id="md-del-btn"
              type="button"
              style={{ display: currentSlug ? 'inline-flex' : 'none' }}
              onClick={() => void deleteDocument()}
            >
              <i className="fa-solid fa-trash" />
            </button>
          </div>
        </div>
        <div id="md-meta" style={{ display: showMeta ? 'flex' : 'none', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
          <div className="admin-modal-grid">
            <div className="admin-input-group">
              <label htmlFor="md-slug">Slug</label>
              <input className="admin-input" id="md-slug" placeholder="my-page" value={slug} onInput={event => setSlugValue(event.currentTarget.value)} />
            </div>
            <div className="admin-input-group">
              <label htmlFor="md-title">Title</label>
              <input className="admin-input" id="md-title" placeholder="Page title" value={title} onInput={event => setTitleValue(event.currentTarget.value)} />
            </div>
          </div>
        </div>
        <div className="admin-editor-wrap">
          <div className="admin-editor-pane">
            <div className="admin-editor-pane-header">
              Editor <span style={{ fontWeight: 400, textTransform: 'none', fontSize: '0.65rem' }}>Ctrl+S</span>
            </div>
            <textarea
              className="admin-editor-textarea"
              id="md-editor"
              placeholder="Write Markdown here..."
              value={body}
              onInput={event => setBodyValue(event.currentTarget.value)}
              onKeyDown={handleEditorKeyDown}
            />
          </div>
          <div className="admin-editor-pane">
            <div className="admin-editor-pane-header">Preview</div>
            <div className="admin-editor-preview" id="md-preview" dangerouslySetInnerHTML={{ __html: `<p>${renderMD(body)}</p>` }} />
          </div>
        </div>
      </div>
    </div>
  )
}

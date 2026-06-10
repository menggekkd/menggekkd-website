import { useEffect, useRef, useState, type ReactElement } from 'react'
import {
  saveAdminDocument,
  type AdminDocument,
  type DocFolder,
} from '../../data/bridge.ts'
import type { IDocumentMeta } from '../../../data/document.ts'
import { markdownToHtml } from '../../../utils/markdown.ts'
import { showToast } from '../../components/Toast.ts'
import { makeDefaultDateDisplay, sectionLabel } from './helpers.tsx'
import { SECTIONS, type Section } from './types.ts'
import { buildDocsDocumentHref } from '../../../docs/routing.ts'

interface DocumentEditorModalProps {
  existing: AdminDocument | null
  currentSection: Section
  folders: DocFolder[]
  onClose: () => void
  onSaved: () => void
}

export function DocumentEditorModal({ existing, currentSection, folders, onClose, onSaved }: DocumentEditorModalProps): ReactElement {
  const now = new Date().toISOString().slice(0, 10)
  const defaultDisplay = makeDefaultDateDisplay()
  const meta = existing?.meta
  const raw = existing?.rawContent || { en: '', zh: '' }
  const seo = existing?.seo || { enabled: true, title: { en: '', zh: '' }, description: { en: '', zh: '' } }
  const [activeLang, setActiveLang] = useState<'en' | 'zh'>('en')
  const [sideBySide, setSideBySide] = useState(false)
  const [seoEnabled, setSeoEnabled] = useState(seo.enabled !== false)
  const [slug, setSlug] = useState(existing?.slug || '')
  const [section, setSection] = useState<Section>((existing?.section || currentSection) as Section)
  const [visibility, setVisibility] = useState<AdminDocument['visibility']>(existing?.visibility || 'public')
  const [selectedFolders, setSelectedFolders] = useState<string[]>(existing?.folders || [])
  const [titleEn, setTitleEn] = useState(typeof meta?.title === 'string' ? meta.title : meta?.title?.en || '')
  const [titleZh, setTitleZh] = useState(typeof meta?.title === 'string' ? meta.title : meta?.title?.zh || '')
  const [summaryEn, setSummaryEn] = useState(meta?.summary ? (typeof meta.summary === 'string' ? meta.summary : meta.summary.en) : '')
  const [summaryZh, setSummaryZh] = useState(meta?.summary ? (typeof meta.summary === 'string' ? meta.summary : meta.summary.zh) : '')
  const [eyebrowEn, setEyebrowEn] = useState(meta?.eyebrow ? (typeof meta.eyebrow === 'string' ? meta.eyebrow : meta.eyebrow.en) : '')
  const [eyebrowZh, setEyebrowZh] = useState(meta?.eyebrow ? (typeof meta.eyebrow === 'string' ? meta.eyebrow : meta.eyebrow.zh) : '')
  const [date, setDate] = useState(meta?.date || now)
  const [dateLabelEn, setDateLabelEn] = useState(meta?.dateLabel ? (typeof meta.dateLabel === 'string' ? meta.dateLabel : meta.dateLabel.en) : 'Last updated')
  const [dateLabelZh, setDateLabelZh] = useState(meta?.dateLabel ? (typeof meta.dateLabel === 'string' ? meta.dateLabel : meta.dateLabel.zh) : '最后更新')
  const [dateDisplayEn, setDateDisplayEn] = useState(meta?.dateDisplay ? (typeof meta.dateDisplay === 'string' ? meta.dateDisplay : meta.dateDisplay.en) : defaultDisplay.en)
  const [dateDisplayZh, setDateDisplayZh] = useState(meta?.dateDisplay ? (typeof meta.dateDisplay === 'string' ? meta.dateDisplay : meta.dateDisplay.zh) : defaultDisplay.zh)
  const [badges, setBadges] = useState((meta?.badges || []).join(', '))
  const [markdownEn, setMarkdownEn] = useState(raw.en)
  const [markdownZh, setMarkdownZh] = useState(raw.zh)
  const [seoTitleEn, setSeoTitleEn] = useState(seo.title?.en || '')
  const [seoTitleZh, setSeoTitleZh] = useState(seo.title?.zh || '')
  const [seoDescriptionEn, setSeoDescriptionEn] = useState(seo.description?.en || '')
  const [seoDescriptionZh, setSeoDescriptionZh] = useState(seo.description?.zh || '')
  const slugRef = useRef(slug)
  const sectionRef = useRef(section)
  const visibilityRef = useRef(visibility)
  const selectedFoldersRef = useRef(selectedFolders)
  const markdownEnRef = useRef(markdownEn)
  const markdownZhRef = useRef(markdownZh)
  const titleEnRef = useRef(titleEn)
  const titleZhRef = useRef(titleZh)
  const summaryEnRef = useRef(summaryEn)
  const summaryZhRef = useRef(summaryZh)

  function setSlugValue(value: string): void { slugRef.current = value; setSlug(value) }
  function setSectionValue(value: Section): void { sectionRef.current = value; setSection(value) }
  function setVisibilityValue(value: AdminDocument['visibility']): void { visibilityRef.current = value; setVisibility(value) }
  function setSelectedFolderValues(value: string[]): void { selectedFoldersRef.current = value; setSelectedFolders(value) }
  function setMarkdownEnValue(value: string): void { markdownEnRef.current = value; setMarkdownEn(value) }
  function setMarkdownZhValue(value: string): void { markdownZhRef.current = value; setMarkdownZh(value) }
  function setTitleEnValue(value: string): void { titleEnRef.current = value; setTitleEn(value) }
  function setTitleZhValue(value: string): void { titleZhRef.current = value; setTitleZh(value) }
  function setSummaryEnValue(value: string): void { summaryEnRef.current = value; setSummaryEn(value) }
  function setSummaryZhValue(value: string): void { summaryZhRef.current = value; setSummaryZh(value) }

  useEffect(() => {
    slugRef.current = slug
    sectionRef.current = section
    visibilityRef.current = visibility
    selectedFoldersRef.current = selectedFolders
    markdownEnRef.current = markdownEn
    markdownZhRef.current = markdownZh
    titleEnRef.current = titleEn
    titleZhRef.current = titleZh
    summaryEnRef.current = summaryEn
    summaryZhRef.current = summaryZh
  }, [markdownEn, markdownZh, section, selectedFolders, slug, summaryEn, summaryZh, titleEn, titleZh, visibility])

  async function saveDocument(): Promise<void> {
    try {
      const cleanSlug = slugRef.current.trim()
      if (!cleanSlug) {
        showToast('Slug is required', 'error')
        return
      }
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
        showToast('Slug: lowercase letters, digits, hyphens only', 'error')
        return
      }

      const metaData: IDocumentMeta = {
        title: { en: titleEnRef.current || cleanSlug, zh: titleZhRef.current || cleanSlug },
        summary: { en: summaryEnRef.current, zh: summaryZhRef.current },
        date,
        dateLabel: { en: dateLabelEn, zh: dateLabelZh },
        dateDisplay: { en: dateDisplayEn, zh: dateDisplayZh },
        eyebrow: { en: eyebrowEn, zh: eyebrowZh },
        badges: badges.split(',').map(item => item.trim()).filter(Boolean),
        items: meta?.items || [],
      }
      const document: AdminDocument = {
        slug: cleanSlug,
        meta: metaData,
        rawContent: { en: markdownEnRef.current, zh: markdownZhRef.current },
        section: sectionRef.current,
        visibility: visibilityRef.current,
        folders: selectedFoldersRef.current,
        seo: {
          enabled: seoEnabled,
          title: { en: seoTitleEn, zh: seoTitleZh },
          description: { en: seoDescriptionEn, zh: seoDescriptionZh },
        },
        createdAt: existing?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      await saveAdminDocument(document)
      showToast(`Document "${cleanSlug}" saved!`, 'success')
      onSaved()
    } catch (error) {
      console.error('[DocManager] Save failed:', error)
      showToast('Save failed', 'error')
    }
  }

  return (
    <div className="admin-modal-overlay" id="doc-overlay" onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <div className="admin-modal admin-modal-wide" style={{ maxWidth: 1050 }}>
        <div className="admin-modal-header">
          <h3>{existing ? 'Edit Document' : 'Create Document'}</h3>
          <button className="admin-modal-close" id="doc-close" type="button" onClick={onClose}><i className="fa-solid fa-xmark" /></button>
        </div>
        <div className="admin-modal-body" style={{ display: 'flex', gap: 20 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', gap: 4, marginBottom: 8, alignItems: 'center' }}>
              <button className={`admin-btn admin-btn-sm admin-btn-secondary doc-lang-tab${activeLang === 'en' ? ' active' : ''}`} type="button" data-lang="en" onClick={() => setActiveLang('en')}>EN</button>
              <button className={`admin-btn admin-btn-sm admin-btn-secondary doc-lang-tab${activeLang === 'zh' ? ' active' : ''}`} type="button" data-lang="zh" onClick={() => setActiveLang('zh')}>中文</button>
              <div style={{ flex: 1 }} />
              <button className="admin-btn admin-btn-sm admin-btn-secondary" id="doc-bilingual-btn" type="button" onClick={() => setSideBySide(value => !value)}><i className="fa-solid fa-columns" /> 双语对照</button>
            </div>
            <div className="doc-lang-panel" data-lang="en" style={{ display: activeLang === 'en' ? '' : 'none' }}>
              <div className="admin-modal-grid">
                <InputGroup id="doc-tEn" label="Title (EN)" value={titleEn} onChange={setTitleEnValue} />
                <InputGroup id="doc-ebEn" label="Eyebrow (EN)" value={eyebrowEn} onChange={setEyebrowEn} placeholder="Optional pre-title" />
              </div>
              <TextAreaGroup id="doc-sEn" label="Summary (EN)" value={summaryEn} onChange={setSummaryEnValue} rows={1} />
              <InputGroup id="doc-dlEn" label="Date Label (EN)" value={dateLabelEn} onChange={setDateLabelEn} />
              <InputGroup id="doc-ddEn" label="Date Display (EN)" value={dateDisplayEn} onChange={setDateDisplayEn} placeholder="e.g. May 21, 2026" />
            </div>
            <div className="doc-lang-panel" data-lang="zh" style={{ display: activeLang === 'zh' ? '' : 'none' }}>
              <div className="admin-modal-grid">
                <InputGroup id="doc-tZh" label="标题 (中文)" value={titleZh} onChange={setTitleZhValue} />
                <InputGroup id="doc-ebZh" label="眉题 (中文)" value={eyebrowZh} onChange={setEyebrowZh} placeholder="可选前置标题" />
              </div>
              <TextAreaGroup id="doc-sZh" label="摘要 (中文)" value={summaryZh} onChange={setSummaryZhValue} rows={1} />
              <InputGroup id="doc-dlZh" label="日期标签 (中文)" value={dateLabelZh} onChange={setDateLabelZh} />
              <InputGroup id="doc-ddZh" label="日期显示 (中文)" value={dateDisplayZh} onChange={setDateDisplayZh} placeholder="如：2026年5月21日" />
            </div>
            <div className="admin-modal-grid" style={{ marginTop: 12 }}>
              <div className="admin-input-group">
                <label htmlFor="doc-slug">Slug *</label>
                <input className="admin-input" id="doc-slug" value={slug} placeholder="my-document" readOnly={!!existing} onInput={event => setSlugValue(event.currentTarget.value)} />
                <span style={{ fontSize: '0.68rem', color: 'var(--a-text-3)' }}>URL: <b id="doc-slug-prev">{buildDocsDocumentHref(section, slug || '...')}</b></span>
              </div>
              <div className="admin-input-group"><label htmlFor="doc-date">Date</label><input type="date" className="admin-input" id="doc-date" value={date} onInput={event => setDate(event.currentTarget.value)} /></div>
              <div className="admin-input-group">
                <label htmlFor="doc-section">Section</label>
                <select className="admin-input" id="doc-section" value={section} onChange={event => setSectionValue(event.currentTarget.value as Section)}>
                  {SECTIONS.map(item => <option key={item} value={item}>{sectionLabel(item)}</option>)}
                </select>
              </div>
              <div className="admin-input-group">
                <label htmlFor="doc-visibility">Visibility</label>
                <select className="admin-input" id="doc-visibility" value={visibility} onChange={event => setVisibilityValue(event.currentTarget.value as AdminDocument['visibility'])}>
                  <option value="public">Public</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="private">Private</option>
                </select>
              </div>
              <div className="admin-input-group">
                <label htmlFor="doc-folders">Folders</label>
                <select className="admin-input" id="doc-folders" multiple style={{ minHeight: 80 }} value={selectedFolders} onChange={event => setSelectedFolderValues(Array.from(event.currentTarget.selectedOptions).map(option => option.value))}>
                  {folders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
                </select>
                <span style={{ fontSize: '0.68rem', color: 'var(--a-text-3)' }}>Ctrl+Click to select multiple</span>
              </div>
              <InputGroup id="doc-badges" label="Badges (comma)" value={badges} onChange={setBadges} placeholder="e.g. Internal, Draft" />
            </div>
            <div style={{ marginTop: 12, padding: 12, background: 'var(--a-glass)', borderRadius: 'var(--a-radius)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--a-text-3)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>SEO Settings</span>
                <div className="admin-checkbox" style={{ cursor: 'pointer' }} id="doc-seo-enabled-wrap" onClick={() => setSeoEnabled(value => !value)}>
                  <div className={`admin-table-check${seoEnabled ? ' checked' : ''}`} id="doc-seo-enabled"><i className="fa-solid fa-circle-check" /></div>
                  <label style={{ cursor: 'pointer', fontSize: '0.78rem' }}>Enable SEO indexing</label>
                </div>
              </div>
              <div id="doc-seo-fields" style={{ display: seoEnabled ? '' : 'none' }}>
                <div className="admin-modal-grid">
                  <InputGroup id="doc-seo-title-en" label="SEO Title (EN)" value={seoTitleEn} onChange={setSeoTitleEn} />
                  <InputGroup id="doc-seo-title-zh" label="SEO Title (ZH)" value={seoTitleZh} onChange={setSeoTitleZh} />
                </div>
                <TextAreaGroup id="doc-seo-desc-en" label="SEO Description (EN)" value={seoDescriptionEn} onChange={setSeoDescriptionEn} rows={1} />
                <TextAreaGroup id="doc-seo-desc-zh" label="SEO Description (ZH)" value={seoDescriptionZh} onChange={setSeoDescriptionZh} rows={1} />
                <div id="doc-seo-preview" style={{ marginTop: 8, padding: 10, background: 'var(--a-bg)', borderRadius: 6, fontFamily: 'Arial,sans-serif' }}>
                  <div style={{ fontSize: '0.68rem', color: 'var(--a-text-3)', marginBottom: 4 }}><i className="fa-solid fa-magnifying-glass" /> SEO Preview</div>
                  <div style={{ fontSize: '0.88rem', color: '#1a0dab', fontWeight: 600, marginBottom: 2 }} id="doc-seo-preview-title">{seoTitleEn || titleEn || slug || 'Document Title'}</div>
                  <div style={{ fontSize: '0.76rem', color: '#006621' }} id="doc-seo-preview-url">menggekkd.me{buildDocsDocumentHref(section, slug || 'your-slug')}</div>
                  <div style={{ fontSize: '0.74rem', color: '#545454', lineHeight: 1.4 }} id="doc-seo-preview-desc">{seoDescriptionEn || summaryEn || ''}</div>
                </div>
              </div>
            </div>
            <div className="admin-editor-wrap" id="doc-editor-wrap" style={{ minHeight: 350, marginTop: 12, gridTemplateRows: sideBySide ? '1fr 1fr' : '1fr' }}>
              <EditorPane id="doc-editor-pane-en" title="Editor (EN)" visible={sideBySide || activeLang === 'en'} textareaId="doc-md-en" value={markdownEn} onChange={setMarkdownEnValue} />
              <EditorPane id="doc-editor-pane-zh" title="Editor (中文)" visible={sideBySide || activeLang === 'zh'} textareaId="doc-md-zh" value={markdownZh} onChange={setMarkdownZhValue} />
              <PreviewPane id="doc-preview-pane-en" title="Preview (EN)" visible={sideBySide || activeLang === 'en'} previewId="doc-prev-en" markdown={markdownEn} />
              <PreviewPane id="doc-preview-pane-zh" title="Preview (中文)" visible={sideBySide || activeLang === 'zh'} previewId="doc-prev-zh" markdown={markdownZh} />
            </div>
          </div>
        </div>
        <div className="admin-modal-actions">
          <button className="admin-btn admin-btn-secondary" id="doc-cancel" type="button" onClick={onClose}>Cancel</button>
          <button className="admin-btn admin-btn-primary" id="doc-save" type="button" onClick={() => void saveDocument()}><i className="fa-solid fa-floppy-disk" /> Save & Publish</button>
        </div>
      </div>
    </div>
  )
}

interface InputGroupProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

function InputGroup({ id, label, value, onChange, placeholder }: InputGroupProps): ReactElement {
  return (
    <div className="admin-input-group">
      <label htmlFor={id}>{label}</label>
      <input className="admin-input" id={id} value={value} placeholder={placeholder} onInput={event => onChange(event.currentTarget.value)} />
    </div>
  )
}

interface TextAreaGroupProps extends InputGroupProps {
  rows: number
}

function TextAreaGroup({ id, label, value, onChange, placeholder, rows }: TextAreaGroupProps): ReactElement {
  return (
    <div className="admin-input-group">
      <label htmlFor={id}>{label}</label>
      <textarea className="admin-input" id={id} rows={rows} value={value} placeholder={placeholder} onInput={event => onChange(event.currentTarget.value)} />
    </div>
  )
}

interface EditorPaneProps {
  id: string
  title: string
  visible: boolean
  textareaId: string
  value: string
  onChange: (value: string) => void
}

function EditorPane({ id, title, visible, textareaId, value, onChange }: EditorPaneProps): ReactElement {
  return (
    <div className="admin-editor-pane" id={id} style={{ display: visible ? '' : 'none' }}>
      <div className="admin-editor-pane-header">{title}</div>
      <textarea className="admin-editor-textarea" id={textareaId} value={value} onInput={event => onChange(event.currentTarget.value)} />
    </div>
  )
}

interface PreviewPaneProps {
  id: string
  title: string
  visible: boolean
  previewId: string
  markdown: string
}

function PreviewPane({ id, title, visible, previewId, markdown }: PreviewPaneProps): ReactElement {
  return (
    <div className="admin-editor-pane" id={id} style={{ display: visible ? '' : 'none' }}>
      <div className="admin-editor-pane-header">{title}</div>
      <div className="admin-editor-preview" id={previewId} dangerouslySetInnerHTML={{ __html: markdownToHtml(markdown) }} />
    </div>
  )
}

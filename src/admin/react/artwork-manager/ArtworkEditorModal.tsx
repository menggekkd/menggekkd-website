import { useRef, useState, type ReactElement } from 'react'
import { openLightbox } from '../../../components/Lightbox.ts'
import { artworks as builtInArtworks } from '../../../data/artworks.ts'
import type { Artwork } from '../../../data/artworks.ts'
import { getLang } from '../../../data/i18n.ts'
import { getAdminArtworks, saveAdminArtworks } from '../../data/bridge.ts'
import { showToast } from '../../components/Toast.ts'
import { ArtworkLibraryPicker } from './ArtworkLibraryPicker.tsx'
import { CATEGORIES, createEmptyArtwork, currentArtworks, normalizeExternalUrls } from './helpers.ts'

interface ArtworkEditorModalProps {
  existing: Artwork | null
  onClose: () => void
  onSaved: () => void
}

export function ArtworkEditorModal({ existing, onClose, onSaved }: ArtworkEditorModalProps): ReactElement {
  const lang = getLang()
  const initialArtwork = existing ?? createEmptyArtwork()
  const [activeLang, setActiveLang] = useState<'en' | 'zh'>('en')
  const [id, setId] = useState(initialArtwork.id)
  const [url, setUrl] = useState(initialArtwork.url)
  const [thumbnail, setThumbnail] = useState(initialArtwork.thumbnail)
  const [titleEn, setTitleEn] = useState(typeof initialArtwork.title === 'string' ? initialArtwork.title : initialArtwork.title.en)
  const [titleZh, setTitleZh] = useState(typeof initialArtwork.title === 'string' ? initialArtwork.title : initialArtwork.title.zh)
  const [descriptionEn, setDescriptionEn] = useState(typeof initialArtwork.description === 'string' ? initialArtwork.description : initialArtwork.description.en)
  const [descriptionZh, setDescriptionZh] = useState(typeof initialArtwork.description === 'string' ? initialArtwork.description : initialArtwork.description.zh)
  const [date, setDate] = useState(initialArtwork.date)
  const [category, setCategory] = useState<Artwork['category']>(initialArtwork.category)
  const [aspectRatio, setAspectRatio] = useState(String(initialArtwork.aspectRatio))
  const [featured, setFeatured] = useState(initialArtwork.featured)
  const [externalUrls, setExternalUrls] = useState<string[]>(() => normalizeExternalUrls(initialArtwork.externalUrl))
  const [pickerOpen, setPickerOpen] = useState(false)
  const aspectRatioRef = useRef(aspectRatio)
  const featuredRef = useRef(featured)
  const externalUrlsRef = useRef(externalUrls)

  function setAspectRatioValue(value: string): void {
    aspectRatioRef.current = value
    setAspectRatio(value)
  }

  function setFeaturedValue(updater: (value: boolean) => boolean): void {
    const nextValue = updater(featuredRef.current)
    featuredRef.current = nextValue
    setFeatured(nextValue)
  }

  function setExternalUrlValues(updater: (value: string[]) => string[]): void {
    const nextUrls = updater(externalUrlsRef.current)
    externalUrlsRef.current = nextUrls
    setExternalUrls(nextUrls)
  }

  function updateExternalUrl(index: number, value: string): void {
    setExternalUrlValues(urls => urls.map((item, itemIndex) => itemIndex === index ? value : item))
  }

  function addExternalUrl(): void {
    setExternalUrlValues(urls => [...urls, ''])
  }

  function removeExternalUrl(index: number): void {
    setExternalUrlValues(urls => {
      if (urls.length <= 1) return ['']
      return urls.filter((_, itemIndex) => itemIndex !== index)
    })
  }

  function chooseImage(imageUrl: string): void {
    setUrl(imageUrl)
    setThumbnail(imageUrl)
    setPickerOpen(false)
  }

  function previewLightbox(): void {
    const currentUrl = url.trim()
    if (!currentUrl) return
    const all = currentArtworks()
    const previewArtwork: Artwork = {
      id,
      url: currentUrl,
      thumbnail: currentUrl,
      title: { en: titleEn, zh: titleZh },
      description: { en: '', zh: '' },
      date,
      category,
      aspectRatio: parseFloat(aspectRatio) || 1,
      featured: false,
    }
    const list = all.some(artwork => artwork.id === previewArtwork.id) ? all : [previewArtwork, ...all]
    openLightbox(previewArtwork.id, list)
  }

  async function saveArtwork(): Promise<void> {
    const cleanedExternalUrls = externalUrlsRef.current.map(item => item.trim()).filter(Boolean)
    const updated: Artwork = {
      id,
      url,
      thumbnail,
      title: { en: titleEn, zh: titleZh },
      description: { en: descriptionEn, zh: descriptionZh },
      date,
      category,
      aspectRatio: parseFloat(aspectRatioRef.current) || 1,
      featured: featuredRef.current,
      externalUrl: cleanedExternalUrls.length > 1 ? cleanedExternalUrls : cleanedExternalUrls[0] || undefined,
    }
    const all = getAdminArtworks().length > 0 ? [...getAdminArtworks()] : [...builtInArtworks]
    const index = all.findIndex(artwork => artwork.id === updated.id)
    if (index >= 0) all[index] = updated
    else all.unshift(updated)

    await saveAdminArtworks(all)
    showToast(`Artwork "${updated.id}" saved`, 'success')
    onSaved()
  }

  return (
    <div className="admin-modal-overlay" id="aw-modal-overlay" onClick={event => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <div className="admin-modal admin-modal-wide" style={{ maxWidth: 960 }}>
        <div className="admin-modal-header">
          <h3>{existing ? (lang === 'zh' ? '编辑作品' : 'Edit Artwork') : (lang === 'zh' ? '新建作品' : 'New Artwork')}</h3>
          <button className="admin-modal-close" id="aw-modal-close" type="button" onClick={onClose}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        <div className="admin-modal-body" style={{ display: 'flex', gap: 20 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
              <button
                className={`admin-btn admin-btn-sm admin-btn-secondary aw-lang-tab${activeLang === 'en' ? ' active' : ''}`}
                type="button"
                data-lang="en"
                onClick={() => setActiveLang('en')}
              >
                EN
              </button>
              <button
                className={`admin-btn admin-btn-sm admin-btn-secondary aw-lang-tab${activeLang === 'zh' ? ' active' : ''}`}
                type="button"
                data-lang="zh"
                onClick={() => setActiveLang('zh')}
              >
                中文
              </button>
            </div>
            <div className="aw-lang-panel" data-lang="en" style={{ display: activeLang === 'en' ? '' : 'none' }}>
              <div className="admin-modal-grid">
                <div className="admin-input-group">
                  <label htmlFor="aw-tEn">Title (EN)</label>
                  <input className="admin-input" id="aw-tEn" value={titleEn} onInput={event => setTitleEn(event.currentTarget.value)} />
                </div>
                <div className="admin-input-group">
                  <label htmlFor="aw-url">Image URL</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input className="admin-input" id="aw-url" value={url} style={{ flex: 1 }} onInput={event => setUrl(event.currentTarget.value)} />
                    <button
                      className="admin-btn admin-btn-sm admin-btn-secondary"
                      id="aw-pick-img"
                      type="button"
                      title={lang === 'zh' ? '从图库选择' : 'Pick from Library'}
                      onClick={() => setPickerOpen(true)}
                    >
                      <i className="fa-solid fa-images" />
                    </button>
                  </div>
                </div>
                <div id="aw-picker-container">
                  {pickerOpen ? <ArtworkLibraryPicker onSelect={chooseImage} onClose={() => setPickerOpen(false)} /> : null}
                </div>
              </div>
              <div className="admin-input-group">
                <label htmlFor="aw-dEn">Description (EN)</label>
                <textarea className="admin-input" id="aw-dEn" rows={2} value={descriptionEn} onInput={event => setDescriptionEn(event.currentTarget.value)} />
              </div>
            </div>
            <div className="aw-lang-panel" data-lang="zh" style={{ display: activeLang === 'zh' ? '' : 'none' }}>
              <div className="admin-modal-grid">
                <div className="admin-input-group">
                  <label htmlFor="aw-tZh">标题 (中文)</label>
                  <input className="admin-input" id="aw-tZh" value={titleZh} onInput={event => setTitleZh(event.currentTarget.value)} />
                </div>
                <div className="admin-input-group">
                  <label htmlFor="aw-url-zh">图片 URL</label>
                  <input className="admin-input" id="aw-url-zh" value={url} readOnly style={{ opacity: 0.55 }} />
                </div>
              </div>
              <div className="admin-input-group">
                <label htmlFor="aw-dZh">描述 (中文)</label>
                <textarea className="admin-input" id="aw-dZh" rows={2} value={descriptionZh} onInput={event => setDescriptionZh(event.currentTarget.value)} />
              </div>
            </div>
            <div className="admin-modal-grid">
              <div className="admin-input-group">
                <label htmlFor="aw-id">ID</label>
                <input className="admin-input" id="aw-id" value={id} onInput={event => setId(event.currentTarget.value)} />
              </div>
              <div className="admin-input-group">
                <label htmlFor="aw-cat">{lang === 'zh' ? '分类' : 'Category'}</label>
                <select className="admin-input" id="aw-cat" value={category} onChange={event => setCategory(event.currentTarget.value as Artwork['category'])}>
                  {CATEGORIES.map(item => <option key={item} value={item}>{item}</option>)}
                </select>
              </div>
              <div className="admin-input-group">
                <label htmlFor="aw-thumb">Thumbnail URL</label>
                <input className="admin-input" id="aw-thumb" value={thumbnail} onInput={event => setThumbnail(event.currentTarget.value)} />
              </div>
              <div className="admin-input-group">
                <label htmlFor="aw-date">Date</label>
                <input type="date" className="admin-input" id="aw-date" value={date} onInput={event => setDate(event.currentTarget.value)} />
              </div>
              <div className="admin-input-group">
                <label htmlFor="aw-ratio">Aspect Ratio</label>
                <input type="number" step="0.01" className="admin-input" id="aw-ratio" value={aspectRatio} onInput={event => setAspectRatioValue(event.currentTarget.value)} />
              </div>
            </div>
            <div className="admin-input-group" style={{ marginTop: 4 }}>
              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>External URLs</span>
                <button className="admin-btn admin-btn-xs admin-btn-secondary" id="aw-ext-add" type="button" onClick={addExternalUrl}>
                  <i className="fa-solid fa-plus" />
                </button>
              </label>
              <div id="aw-ext-list" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {externalUrls.map((externalUrl, index) => (
                  <div className="aw-ext-row" key={index} style={{ display: 'flex', gap: 6 }}>
                    <input
                      className="admin-input aw-ext-input"
                      value={externalUrl}
                      placeholder="https://..."
                      style={{ flex: 1 }}
                      onInput={event => updateExternalUrl(index, event.currentTarget.value)}
                    />
                    <button
                      className="admin-btn admin-btn-danger admin-btn-xs aw-ext-remove"
                      type="button"
                      title={lang === 'zh' ? '移除' : 'Remove'}
                      onClick={() => removeExternalUrl(index)}
                    >
                      <i className="fa-solid fa-minus" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="admin-checkbox" style={{ marginTop: 12, cursor: 'pointer' }} id="aw-feat-wrap" onClick={() => setFeaturedValue(value => !value)}>
              <div className={`admin-table-check${featured ? ' checked' : ''}`} id="aw-feat">
                <i className="fa-solid fa-circle-check" />
              </div>
              <label style={{ cursor: 'pointer' }}>{lang === 'zh' ? '在首页轮播展示' : 'Featured in Carousel'}</label>
            </div>
          </div>
          <div style={{ flex: '0 0 260px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--a-text-3)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Preview
            </div>
            <div
              id="aw-preview"
              style={{
                flex: 1,
                borderRadius: 'var(--a-radius)',
                overflow: 'hidden',
                background: 'var(--a-glass)',
                minHeight: 200,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: url ? 'pointer' : 'default',
              }}
              onClick={previewLightbox}
            >
              {url ? (
                <img
                  src={url}
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                  onError={event => {
                    event.currentTarget.style.display = 'none'
                  }}
                  title="Click to open lightbox"
                  alt=""
                />
              ) : (
                <span style={{ color: 'var(--a-text-3)', fontSize: '0.8rem' }}>Enter image URL to preview</span>
              )}
            </div>
          </div>
        </div>
        <div className="admin-modal-actions">
          <button className="admin-btn admin-btn-secondary" id="aw-modal-cancel" type="button" onClick={onClose}>
            {lang === 'zh' ? '取消' : 'Cancel'}
          </button>
          <button className="admin-btn admin-btn-primary" id="aw-modal-save" type="button" onClick={() => void saveArtwork()}>
            <i className="fa-solid fa-floppy-disk" /> {lang === 'zh' ? '保存' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}

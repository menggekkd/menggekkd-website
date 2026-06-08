import { useMemo, useRef, useState, type ReactElement } from 'react'
import { openLightbox } from '../../components/Lightbox.ts'
import { artworks as builtInArtworks } from '../../data/artworks.ts'
import type { Artwork } from '../../data/artworks.ts'
import { getLang } from '../../data/i18n.ts'
import { downloadAsJSON, getAdminArtworks, saveAdminArtworks } from '../data/bridge.ts'
import { getLocalFolders, getLocalImages } from '../utils/api.ts'
import type { ImageRecord } from '../utils/api.ts'
import { showToast } from '../components/Toast.ts'

const CATEGORIES: Artwork['category'][] = ['illustrations', '3d', 'videos']

function currentArtworks(): Artwork[] {
  const adminArtworks = getAdminArtworks()
  return adminArtworks.length > 0 ? adminArtworks : builtInArtworks
}

function localizedText(text: Artwork['title']): string {
  return typeof text === 'string' ? text : text.en
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

function createArtworkId(): string {
  return `aw-${today().replace(/-/g, '')}-${String(Date.now() % 1000).padStart(3, '0')}`
}

function createEmptyArtwork(): Artwork {
  return {
    id: createArtworkId(),
    url: '',
    thumbnail: '',
    title: { en: '', zh: '' },
    description: { en: '', zh: '' },
    date: today(),
    category: 'illustrations',
    aspectRatio: 1,
    featured: false,
  }
}

function normalizeExternalUrls(externalUrl: Artwork['externalUrl']): string[] {
  if (Array.isArray(externalUrl)) return externalUrl
  return externalUrl ? [externalUrl] : ['']
}

function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const base = 1024
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.floor(Math.log(bytes) / Math.log(base))
  return `${parseFloat((bytes / Math.pow(base, index)).toFixed(1))} ${units[index]}`
}

export function ArtworkManagerIsland(): ReactElement {
  const [version, setVersion] = useState(0)
  const [modalId, setModalId] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [newModalNonce, setNewModalNonce] = useState(0)
  const artworks = useMemo(() => currentArtworks(), [version])

  function refresh(): void {
    setVersion(value => value + 1)
  }

  function openNewModal(): void {
    setNewModalNonce(value => value + 1)
    setModalId(null)
    setIsCreating(true)
  }

  function closeModal(): void {
    setIsCreating(false)
    setModalId(null)
  }

  function exportArtworks(): void {
    downloadAsJSON(currentArtworks(), 'artworks-export.json')
    showToast('Exported artworks.json', 'success')
  }

  async function deleteArtwork(id: string): Promise<void> {
    if (!window.confirm(`Delete artwork "${id}"?`)) return
    await saveAdminArtworks(currentArtworks().filter(artwork => artwork.id !== id))
    showToast('Artwork deleted', 'success')
    refresh()
  }

  const activeArtwork = modalId ? currentArtworks().find(artwork => artwork.id === modalId) ?? null : null
  const isModalOpen = isCreating || !!activeArtwork

  return (
    <div data-react-island="artwork-manager">
      <div className="admin-card">
        <div className="admin-card-header">
          <h3><i className="fa-solid fa-paintbrush" /> Artwork Gallery</h3>
          <div className="admin-toolbar">
            <span style={{ fontSize: '0.82rem', color: 'var(--a-text-2)' }}>{artworks.length} artworks</span>
            <button className="admin-btn admin-btn-secondary admin-btn-sm" id="aw-export-btn" type="button" onClick={exportArtworks}>
              <i className="fa-solid fa-download" /> Export
            </button>
            <button className="admin-btn admin-btn-primary admin-btn-sm" id="aw-new-btn" type="button" onClick={openNewModal}>
              <i className="fa-solid fa-plus" /> New
            </button>
          </div>
        </div>
        <div className="admin-table-wrap" id="aw-table-container">
          {artworks.length === 0 ? (
            <div className="admin-empty-state">
              <i className="fa-solid fa-palette" />
              <h3>No artworks yet</h3>
              <p>Add your first artwork to populate the portfolio gallery.</p>
              <button className="admin-btn admin-btn-primary" id="aw-empty-new-btn" type="button" onClick={openNewModal}>
                <i className="fa-solid fa-plus" /> Create First Artwork
              </button>
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th />
                  <th>ID</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Featured</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {artworks.map(artwork => (
                  <tr key={artwork.id}>
                    <td style={{ width: 44 }}>
                      <img
                        src={artwork.thumbnail}
                        style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 6 }}
                        onError={event => {
                          event.currentTarget.style.display = 'none'
                        }}
                        alt=""
                      />
                    </td>
                    <td><code style={{ fontSize: '0.7rem' }}>{artwork.id}</code></td>
                    <td>{localizedText(artwork.title)}</td>
                    <td>
                      <span style={{ textTransform: 'uppercase', fontSize: '0.68rem', color: 'var(--a-accent)', fontWeight: 600 }}>
                        {artwork.category}
                      </span>
                    </td>
                    <td className="col-mono">{artwork.date}</td>
                    <td>
                      <i
                        className={artwork.featured ? 'fa-solid fa-star' : 'fa-regular fa-star'}
                        style={{ color: artwork.featured ? 'var(--a-warning)' : 'var(--a-text-3)' }}
                      />
                    </td>
                    <td>
                      <button className="admin-btn admin-btn-secondary admin-btn-xs aw-edit-btn" type="button" data-id={artwork.id} onClick={() => setModalId(artwork.id)}>
                        <i className="fa-solid fa-pen" />
                      </button>
                      <button className="admin-btn admin-btn-danger admin-btn-xs aw-del-btn" type="button" data-id={artwork.id} onClick={() => void deleteArtwork(artwork.id)}>
                        <i className="fa-solid fa-trash" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {isModalOpen ? (
        <ArtworkModal
          key={activeArtwork?.id ?? `new-${newModalNonce}`}
          existing={activeArtwork}
          onClose={closeModal}
          onSaved={() => {
            closeModal()
            refresh()
          }}
        />
      ) : null}
    </div>
  )
}

interface ArtworkModalProps {
  existing: Artwork | null
  onClose: () => void
  onSaved: () => void
}

function ArtworkModal({ existing, onClose, onSaved }: ArtworkModalProps): ReactElement {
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

interface ArtworkLibraryPickerProps {
  onSelect: (url: string) => void
  onClose: () => void
}

function ArtworkLibraryPicker({ onSelect, onClose }: ArtworkLibraryPickerProps): ReactElement {
  const lang = getLang()
  const [folder, setFolder] = useState('')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [search, setSearch] = useState('')
  const [folderSearch, setFolderSearch] = useState('')
  const images = useMemo(() => getLocalImages(), [])
  const folders = useMemo(() => getLocalFolders(), [])
  const filteredFolders = folders.filter(item => !folderSearch || item.name.toLowerCase().includes(folderSearch.toLowerCase()))
  const folderImages = folder ? images.filter(image => (image.folders || []).includes(folder)) : images
  const filteredImages = folderImages.filter(image => {
    const query = search.trim().toLowerCase()
    if (!query) return true
    return image.filename.toLowerCase().includes(query) || (image.tags || []).some(tag => tag.toLowerCase().includes(query))
  })

  return (
    <div className="admin-modal-overlay" id="aw-picker-overlay" onClick={event => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <div className="admin-modal" style={{ maxWidth: 820, width: '95%' }}>
        <div className="admin-modal-header">
          <h3><i className="fa-solid fa-images" /> {lang === 'zh' ? '从图库选择' : 'Pick from Library'}</h3>
          <button className="admin-modal-close" id="aw-picker-close-modal" type="button" onClick={onClose}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        <div className="admin-modal-body" style={{ display: 'flex', flexDirection: 'row', gap: 16 }}>
          <div style={{ width: 155, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div className="admin-search-wrap" style={{ width: '100%', marginBottom: 4 }}>
              <i className="fa-solid fa-magnifying-glass" />
              <input
                className="admin-search-input"
                id="aw-picker-folder-search"
                type="text"
                placeholder={lang === 'zh' ? '筛选文件夹...' : 'Filter folders...'}
                style={{ width: '100%' }}
                value={folderSearch}
                onInput={event => setFolderSearch(event.currentTarget.value)}
              />
            </div>
            <div id="aw-picker-folders" style={{ display: 'flex', flexDirection: 'column', gap: 2, overflowY: 'auto', maxHeight: 320 }}>
              <FolderItem active={folder === ''} name={lang === 'zh' ? '全部' : 'All'} count={images.length} icon="fa-solid fa-folder-open" onClick={() => setFolder('')} />
              {filteredFolders.map(item => (
                <FolderItem
                  key={item.name}
                  active={folder === item.name}
                  name={item.name}
                  count={images.filter(image => (image.folders || []).includes(item.name)).length}
                  icon="fa-solid fa-folder"
                  onClick={() => setFolder(item.name)}
                />
              ))}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="admin-search-wrap" style={{ flex: 1 }}>
                <i className="fa-solid fa-magnifying-glass" />
                <input
                  className="admin-search-input"
                  id="aw-picker-search"
                  type="text"
                  placeholder={lang === 'zh' ? '搜索图片...' : 'Search images...'}
                  style={{ width: '100%' }}
                  value={search}
                  onInput={event => setSearch(event.currentTarget.value)}
                />
              </div>
              <button className={`admin-btn-icon${view === 'grid' ? ' active' : ''}`} id="aw-picker-grid-btn" type="button" title="Grid" onClick={() => setView('grid')}>
                <i className="fa-solid fa-table-cells" />
              </button>
              <button className={`admin-btn-icon${view === 'list' ? ' active' : ''}`} id="aw-picker-list-btn" type="button" title="List" onClick={() => setView('list')}>
                <i className="fa-solid fa-list" />
              </button>
            </div>
            <div id="aw-picker-grid" className={view === 'grid' ? 'admin-image-grid' : ''} style={{ minHeight: 200, maxHeight: 340, overflowY: 'auto' }}>
              <PickerImages images={filteredImages} view={view} onSelect={onSelect} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

interface FolderItemProps {
  active: boolean
  name: string
  count: number
  icon: string
  onClick: () => void
}

function FolderItem({ active, name, count, icon, onClick }: FolderItemProps): ReactElement {
  return (
    <div className={`admin-im-folder-item ${active ? 'active' : ''}`} data-folder={name} style={{ cursor: 'pointer' }} onClick={onClick}>
      <i className={icon} />
      <span>{name}</span>
      <span className="admin-im-folder-count">{count}</span>
    </div>
  )
}

interface PickerImagesProps {
  images: ImageRecord[]
  view: 'grid' | 'list'
  onSelect: (url: string) => void
}

function PickerImages({ images, view, onSelect }: PickerImagesProps): ReactElement {
  const lang = getLang()
  if (images.length === 0) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: 'var(--a-text-3)', fontSize: '0.84rem' }}>
        {lang === 'zh' ? '无匹配图片' : 'No matching images'}
      </div>
    )
  }

  if (view === 'list') {
    return (
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Preview</th>
              <th>Name</th>
              <th>Size</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {images.map(image => {
              const imageUrl = image.webpUrl || image.url
              return (
                <tr className="aw-picker-row" key={image.id} data-url={imageUrl} data-thumb={imageUrl} style={{ cursor: 'pointer' }} onClick={() => onSelect(imageUrl)}>
                  <td><img src={imageUrl} alt="" className="admin-im-table-thumb" loading="lazy" /></td>
                  <td>{image.filename}</td>
                  <td className="col-mono">{formatSize(image.webpSize || image.size)}</td>
                  <td className="col-mono">{new Date(image.uploadedAt).toLocaleDateString()}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <>
      {images.map(image => {
        const imageUrl = image.webpUrl || image.url
        return (
          <div className="admin-image-card aw-picker-card" key={image.id} data-url={imageUrl} title={image.filename} style={{ cursor: 'pointer' }} onClick={() => onSelect(imageUrl)}>
            <img src={imageUrl} alt="" loading="lazy" />
            <div className="img-info"><div className="img-name">{image.filename}</div></div>
          </div>
        )
      })}
    </>
  )
}

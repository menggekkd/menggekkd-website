import { useRef, useState, type ReactElement } from 'react'
import { openLightbox } from '../../../site/components/Lightbox.ts'
import { artworks as builtInArtworks } from '../../../data/artworks.ts'
import type { Artwork } from '../../../data/artworks.ts'
import { getLang } from '../../../data/i18n.ts'
import { getAdminArtworks, saveAdminArtworks } from '../../data/bridge.ts'
import { showToast } from '../../components/Toast.ts'
import { ArtworkExternalUrlsField } from './ArtworkExternalUrlsField.tsx'
import { ArtworkLocalizedFields } from './ArtworkLocalizedFields.tsx'
import { ArtworkMetadataFields } from './ArtworkMetadataFields.tsx'
import { ArtworkPreviewPane } from './ArtworkPreviewPane.tsx'
import { createEmptyArtwork, currentArtworks, normalizeExternalUrls } from './helpers.ts'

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

    try {
      await saveAdminArtworks(all)
      showToast(`Artwork "${updated.id}" saved`, 'success')
      onSaved()
    } catch (error) {
      console.error('[ArtworkManager] Save failed:', error)
      showToast('Save failed', 'error')
    }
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
            <ArtworkLocalizedFields
              activeLang={activeLang}
              descriptionEn={descriptionEn}
              descriptionZh={descriptionZh}
              lang={lang}
              pickerOpen={pickerOpen}
              titleEn={titleEn}
              titleZh={titleZh}
              url={url}
              onChooseImage={chooseImage}
              onClosePicker={() => setPickerOpen(false)}
              onOpenPicker={() => setPickerOpen(true)}
              onSetActiveLang={setActiveLang}
              onSetDescriptionEn={setDescriptionEn}
              onSetDescriptionZh={setDescriptionZh}
              onSetTitleEn={setTitleEn}
              onSetTitleZh={setTitleZh}
              onSetUrl={setUrl}
            />
            <ArtworkMetadataFields
              aspectRatio={aspectRatio}
              category={category}
              date={date}
              id={id}
              lang={lang}
              thumbnail={thumbnail}
              onSetAspectRatio={setAspectRatioValue}
              onSetCategory={setCategory}
              onSetDate={setDate}
              onSetId={setId}
              onSetThumbnail={setThumbnail}
            />
            <ArtworkExternalUrlsField
              externalUrls={externalUrls}
              lang={lang}
              onAdd={addExternalUrl}
              onRemove={removeExternalUrl}
              onUpdate={updateExternalUrl}
            />
            <div className="admin-checkbox" style={{ marginTop: 12, cursor: 'pointer' }} id="aw-feat-wrap" onClick={() => setFeaturedValue(value => !value)}>
              <div className={`admin-table-check${featured ? ' checked' : ''}`} id="aw-feat">
                <i className="fa-solid fa-circle-check" />
              </div>
              <label style={{ cursor: 'pointer' }}>{lang === 'zh' ? '在首页轮播展示' : 'Featured in Carousel'}</label>
            </div>
          </div>
          <ArtworkPreviewPane url={url} onPreview={previewLightbox} />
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

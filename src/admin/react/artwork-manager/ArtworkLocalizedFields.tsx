import { type ReactElement } from 'react'
import { ArtworkLibraryPicker } from './ArtworkLibraryPicker.tsx'

interface ArtworkLocalizedFieldsProps {
  activeLang: 'en' | 'zh'
  descriptionEn: string
  descriptionZh: string
  lang: string
  pickerOpen: boolean
  titleEn: string
  titleZh: string
  url: string
  onChooseImage: (imageUrl: string) => void
  onOpenPicker: () => void
  onSetActiveLang: (lang: 'en' | 'zh') => void
  onSetDescriptionEn: (value: string) => void
  onSetDescriptionZh: (value: string) => void
  onSetTitleEn: (value: string) => void
  onSetTitleZh: (value: string) => void
  onSetUrl: (value: string) => void
  onClosePicker: () => void
}

export function ArtworkLocalizedFields({
  activeLang,
  descriptionEn,
  descriptionZh,
  lang,
  pickerOpen,
  titleEn,
  titleZh,
  url,
  onChooseImage,
  onClosePicker,
  onOpenPicker,
  onSetActiveLang,
  onSetDescriptionEn,
  onSetDescriptionZh,
  onSetTitleEn,
  onSetTitleZh,
  onSetUrl,
}: ArtworkLocalizedFieldsProps): ReactElement {
  return (
    <>
      <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
        <button
          className={`admin-btn admin-btn-sm admin-btn-secondary aw-lang-tab${activeLang === 'en' ? ' active' : ''}`}
          type="button"
          data-lang="en"
          onClick={() => onSetActiveLang('en')}
        >
          EN
        </button>
        <button
          className={`admin-btn admin-btn-sm admin-btn-secondary aw-lang-tab${activeLang === 'zh' ? ' active' : ''}`}
          type="button"
          data-lang="zh"
          onClick={() => onSetActiveLang('zh')}
        >
          中文
        </button>
      </div>
      <div className="aw-lang-panel" data-lang="en" style={{ display: activeLang === 'en' ? '' : 'none' }}>
        <div className="admin-modal-grid">
          <div className="admin-input-group">
            <label htmlFor="aw-tEn">Title (EN)</label>
            <input className="admin-input" id="aw-tEn" value={titleEn} onInput={event => onSetTitleEn(event.currentTarget.value)} />
          </div>
          <div className="admin-input-group">
            <label htmlFor="aw-url">Image URL</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input className="admin-input" id="aw-url" value={url} style={{ flex: 1 }} onInput={event => onSetUrl(event.currentTarget.value)} />
              <button
                className="admin-btn admin-btn-sm admin-btn-secondary"
                id="aw-pick-img"
                type="button"
                title={lang === 'zh' ? '从图库选择' : 'Pick from Library'}
                onClick={onOpenPicker}
              >
                <i className="fa-solid fa-images" />
              </button>
            </div>
          </div>
          <div id="aw-picker-container">
            {pickerOpen ? <ArtworkLibraryPicker onSelect={onChooseImage} onClose={onClosePicker} /> : null}
          </div>
        </div>
        <div className="admin-input-group">
          <label htmlFor="aw-dEn">Description (EN)</label>
          <textarea className="admin-input" id="aw-dEn" rows={2} value={descriptionEn} onInput={event => onSetDescriptionEn(event.currentTarget.value)} />
        </div>
      </div>
      <div className="aw-lang-panel" data-lang="zh" style={{ display: activeLang === 'zh' ? '' : 'none' }}>
        <div className="admin-modal-grid">
          <div className="admin-input-group">
            <label htmlFor="aw-tZh">标题 (中文)</label>
            <input className="admin-input" id="aw-tZh" value={titleZh} onInput={event => onSetTitleZh(event.currentTarget.value)} />
          </div>
          <div className="admin-input-group">
            <label htmlFor="aw-url-zh">图片 URL</label>
            <input className="admin-input" id="aw-url-zh" value={url} readOnly style={{ opacity: 0.55 }} />
          </div>
        </div>
        <div className="admin-input-group">
          <label htmlFor="aw-dZh">描述 (中文)</label>
          <textarea className="admin-input" id="aw-dZh" rows={2} value={descriptionZh} onInput={event => onSetDescriptionZh(event.currentTarget.value)} />
        </div>
      </div>
    </>
  )
}

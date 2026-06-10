import { useRef, useState, type ReactElement } from 'react'
import { getLang, type LocalizedString } from '../../../data/i18n.ts'
import { showToast } from '../../components/Toast.ts'
import { updateImageViaAPI, updateLocalImage, type ImageFolder, type ImageRecord } from '../../utils/api.ts'
import { formatSize, imageUrl, openLightboxAdapter } from './helpers.ts'

interface ImageEditorModalProps {
  image: ImageRecord
  folders: ImageFolder[]
  onClose: () => void
  onSaved: () => void
}

export function ImageEditorModal({ image, folders, onClose, onSaved }: ImageEditorModalProps): ReactElement {
  const lang = getLang()
  const [activeLang, setActiveLang] = useState<'en' | 'zh'>('en')
  const nameRef = useRef<HTMLInputElement>(null)
  const altEnRef = useRef<HTMLInputElement>(null)
  const altZhRef = useRef<HTMLInputElement>(null)
  const descEnRef = useRef<HTMLTextAreaElement>(null)
  const descZhRef = useRef<HTMLTextAreaElement>(null)
  const tagsRef = useRef<HTMLInputElement>(null)
  const folderRef = useRef<HTMLSelectElement>(null)
  const dateRef = useRef<HTMLInputElement>(null)
  const dateValue = image.uploadedAt ? new Date(image.uploadedAt).toISOString().slice(0, 16) : ''
  const aspectRatio = image.aspectRatio || (image.width && image.height ? image.width / image.height : 0)
  const altEn = typeof image.alt === 'string' ? image.alt : image.alt?.en ?? ''
  const altZh = typeof image.alt === 'string' ? '' : image.alt?.zh ?? ''
  const descEn = typeof image.description === 'string' ? image.description : image.description?.en ?? ''
  const descZh = typeof image.description === 'string' ? '' : image.description?.zh ?? ''

  function saveImage(): void {
    const filename = nameRef.current?.value.trim() || ''
    const altEnValue = altEnRef.current?.value.trim() || ''
    const altZhValue = altZhRef.current?.value.trim() || ''
    const descEnValue = descEnRef.current?.value.trim() || ''
    const descZhValue = descZhRef.current?.value.trim() || ''
    const tags = (tagsRef.current?.value || '').split(',').map(tag => tag.trim()).filter(Boolean)
    const folder = folderRef.current?.value || ''
    const uploadedAt = dateRef.current?.value ? new Date(dateRef.current.value).toISOString() : undefined
    const alt: LocalizedString | undefined = (altEnValue || altZhValue) ? { en: altEnValue, zh: altZhValue } : undefined
    const description: LocalizedString | undefined = (descEnValue || descZhValue) ? { en: descEnValue, zh: descZhValue } : undefined
    const patch: Partial<ImageRecord> = {
      filename: filename || undefined,
      alt,
      description,
      tags: tags.length ? tags : undefined,
      folders: folder ? [folder] : [],
      uploadedAt,
    }

    updateLocalImage(image.id, patch)
    void updateImageViaAPI(image.id, patch)
    showToast(lang === 'zh' ? '图片信息已更新' : 'Image info updated', 'success')
    onSaved()
  }

  return (
    <div className="admin-modal-overlay" id="im-modal-overlay" onClick={event => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <div className="admin-modal admin-modal-wide">
        <div className="admin-modal-header">
          <h3><i className="fa-solid fa-pen-to-square" /> {lang === 'zh' ? '编辑图片' : 'Edit Image'}</h3>
          <button className="admin-modal-close" id="im-modal-close" type="button" onClick={onClose}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        <div className="admin-modal-body">
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            <div style={{ flexShrink: 0, textAlign: 'center' }}>
              <img
                src={imageUrl(image)}
                alt=""
                id="im-edit-preview"
                style={{ width: 160, height: 160, objectFit: 'cover', borderRadius: 'var(--a-radius)', cursor: 'pointer' }}
                title={lang === 'zh' ? '点击预览' : 'Click to preview'}
                onClick={() => openLightboxAdapter(image, [image])}
              />
              <div style={{ fontSize: '0.72rem', color: 'var(--a-text-2)', marginTop: 6, fontFamily: 'var(--font-mono, monospace)' }}>
                {image.width || '?'}x{image.height || '?'} - {aspectRatio ? aspectRatio.toFixed(2) : '?'}:1 - {formatSize(image.webpSize || image.size)}
              </div>
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="admin-input-group">
                <label htmlFor="im-edit-name">{lang === 'zh' ? '文件名' : 'Filename'}</label>
                <input className="admin-input" id="im-edit-name" defaultValue={image.filename} ref={nameRef} />
              </div>
              <div style={{ display: 'flex', gap: 4, marginBottom: 2 }}>
                <button className={`admin-btn admin-btn-sm admin-btn-secondary im-lang-tab ${activeLang === 'en' ? 'active' : ''}`} data-lang="en" type="button" onClick={() => setActiveLang('en')}>EN</button>
                <button className={`admin-btn admin-btn-sm admin-btn-secondary im-lang-tab ${activeLang === 'zh' ? 'active' : ''}`} data-lang="zh" type="button" onClick={() => setActiveLang('zh')}>中文</button>
              </div>
              <div className="im-lang-panel" data-lang="en" style={{ display: activeLang === 'en' ? '' : 'none' }}>
                <div className="admin-input-group">
                  <label htmlFor="im-edit-alt-en">Alt / Caption (EN)</label>
                  <input className="admin-input" id="im-edit-alt-en" defaultValue={altEn} placeholder="Descriptive alt text..." ref={altEnRef} />
                </div>
                <div className="admin-input-group">
                  <label htmlFor="im-edit-desc-en">Description (EN)</label>
                  <textarea className="admin-input" id="im-edit-desc-en" rows={2} defaultValue={descEn} placeholder="Additional notes..." ref={descEnRef} />
                </div>
              </div>
              <div className="im-lang-panel" data-lang="zh" style={{ display: activeLang === 'zh' ? '' : 'none' }}>
                <div className="admin-input-group">
                  <label htmlFor="im-edit-alt-zh">Alt / 说明 (中文)</label>
                  <input className="admin-input" id="im-edit-alt-zh" defaultValue={altZh} placeholder="图片替代文本..." ref={altZhRef} />
                </div>
                <div className="admin-input-group">
                  <label htmlFor="im-edit-desc-zh">描述 (中文)</label>
                  <textarea className="admin-input" id="im-edit-desc-zh" rows={2} defaultValue={descZh} placeholder="附加备注..." ref={descZhRef} />
                </div>
              </div>
            </div>
          </div>
          <div className="admin-input-group">
            <label htmlFor="im-edit-tags">Tags ({lang === 'zh' ? '逗号分隔' : 'comma-separated'})</label>
            <input className="admin-input" id="im-edit-tags" defaultValue={(image.tags || []).join(', ')} placeholder="tag1, tag2, ..." ref={tagsRef} />
          </div>
          <div className="admin-modal-grid">
            <div className="admin-input-group">
              <label htmlFor="im-edit-folder">{lang === 'zh' ? '文件夹' : 'Folder'}</label>
              <select className="admin-input" id="im-edit-folder" defaultValue={(image.folders || [])[0] || ''} ref={folderRef}>
                <option value="">{lang === 'zh' ? '根目录' : 'Root'}</option>
                {folders.map(folder => <option value={folder.name} key={folder.id}>{folder.name}</option>)}
              </select>
            </div>
            <div className="admin-input-group">
              <label htmlFor="im-edit-date">{lang === 'zh' ? '上传日期' : 'Upload Date'}</label>
              <input type="datetime-local" className="admin-input" id="im-edit-date" defaultValue={dateValue} ref={dateRef} />
            </div>
            <div className="admin-input-group">
              <label>ID</label>
              <input className="admin-input" value={image.id} readOnly style={{ opacity: 0.55 }} />
            </div>
            <div className="admin-input-group">
              <label>{lang === 'zh' ? '原始大小' : 'Original Size'}</label>
              <input className="admin-input" value={`${formatSize(image.size)} (WebP: ${formatSize(image.webpSize || image.size)})`} readOnly style={{ opacity: 0.55 }} />
            </div>
          </div>
        </div>
        <div className="admin-modal-actions">
          <button className="admin-btn admin-btn-secondary" id="im-modal-cancel" type="button" onClick={onClose}>{lang === 'zh' ? '取消' : 'Cancel'}</button>
          <button className="admin-btn admin-btn-primary" id="im-modal-save" type="button" onClick={saveImage}>
            <i className="fa-solid fa-floppy-disk" /> {lang === 'zh' ? '保存' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}

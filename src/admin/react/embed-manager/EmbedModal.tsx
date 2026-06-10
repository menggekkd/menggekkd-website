import { useEffect, useState, type ReactElement } from 'react'
import { embeds as builtInEmbeds } from '../../../data/embeds.ts'
import type { EmbedItem, EmbedType } from '../../../data/embeds.ts'
import { getLang } from '../../../data/i18n.ts'
import { getSafeEmbedUrl } from '../../../utils/embedUrl.ts'
import { showToast } from '../../components/Toast.ts'
import { getAdminEmbeds, saveAdminEmbeds } from '../../data/bridge.ts'
import { EMBED_TYPES, getAutoExternalUrl } from './helpers.ts'

interface EmbedModalProps {
  existing: EmbedItem | null
  onClose: () => void
  onSaved: () => void
}

export function EmbedModal({ existing, onClose, onSaved }: EmbedModalProps): ReactElement {
  const lang = getLang()
  const initialAspectRatio = existing?.aspectRatio ?? 16 / 9
  const [activeLang, setActiveLang] = useState<'en' | 'zh'>('en')
  const [id, setId] = useState(existing?.id ?? `em-${Date.now()}`)
  const [type, setType] = useState<EmbedType>(existing?.type ?? 'youtube')
  const [iframeUrl, setIframeUrl] = useState(existing?.iframeUrl ?? '')
  const [externalUrl, setExternalUrl] = useState(existing?.externalUrl ?? '')
  const [titleEn, setTitleEn] = useState(typeof existing?.title === 'string' ? existing.title : existing?.title.en ?? '')
  const [titleZh, setTitleZh] = useState(typeof existing?.title === 'string' ? existing.title : existing?.title.zh ?? '')
  const [width, setWidth] = useState('1280')
  const [height, setHeight] = useState(String(Math.round(1280 / initialAspectRatio)))
  const [aspectRatio, setAspectRatio] = useState(initialAspectRatio)

  useEffect(() => {
    const widthValue = parseFloat(width) || 0
    const heightValue = parseFloat(height) || 0
    setAspectRatio(heightValue > 0 ? widthValue / heightValue : 0)
  }, [height, width])

  useEffect(() => {
    if (type === 'generic') return
    const nextExternalUrl = getAutoExternalUrl(type, iframeUrl)
    if (nextExternalUrl) setExternalUrl(nextExternalUrl)
  }, [iframeUrl, type])

  async function saveEmbed(): Promise<void> {
    const safeIframeUrl = getSafeEmbedUrl(type, iframeUrl)
    if (!safeIframeUrl) {
      showToast('Unsupported iframe URL', 'error')
      return
    }

    const updated: EmbedItem = {
      id,
      type,
      iframeUrl: safeIframeUrl,
      externalUrl: externalUrl || undefined,
      title: { en: titleEn, zh: titleZh },
      aspectRatio: aspectRatio || 16 / 9,
    }
    const all = getAdminEmbeds().length > 0 ? [...getAdminEmbeds()] : [...builtInEmbeds]
    const index = all.findIndex(embed => embed.id === updated.id)
    if (index >= 0) all[index] = updated
    else all.unshift(updated)

    try {
      await saveAdminEmbeds(all)
      showToast('Embed saved', 'success')
      onSaved()
    } catch (error) {
      console.error('[EmbedManager] Save failed:', error)
      showToast('Save failed', 'error')
    }
  }

  const safePreviewUrl = getSafeEmbedUrl(type, iframeUrl)
  const previewAspectRatio = aspectRatio || 16 / 9

  return (
    <div className="admin-modal-overlay" id="em-overlay" onClick={event => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <div className="admin-modal admin-modal-wide" style={{ maxWidth: 960 }}>
        <div className="admin-modal-header">
          <h3>{existing ? (lang === 'zh' ? '编辑嵌入' : 'Edit Embed') : (lang === 'zh' ? '新建嵌入' : 'New Embed')}</h3>
          <button className="admin-modal-close" id="em-close" type="button" onClick={onClose}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        <div className="admin-modal-body" style={{ display: 'flex', gap: 20 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
              <button
                className={`admin-btn admin-btn-sm admin-btn-secondary em-lang-tab${activeLang === 'en' ? ' active' : ''}`}
                type="button"
                data-lang="en"
                onClick={() => setActiveLang('en')}
              >
                EN
              </button>
              <button
                className={`admin-btn admin-btn-sm admin-btn-secondary em-lang-tab${activeLang === 'zh' ? ' active' : ''}`}
                type="button"
                data-lang="zh"
                onClick={() => setActiveLang('zh')}
              >
                中文
              </button>
            </div>
            <div className="em-lang-panel" data-lang="en" style={{ display: activeLang === 'en' ? '' : 'none' }}>
              <div className="admin-modal-grid">
                <div className="admin-input-group">
                  <label htmlFor="em-tEn">Title (EN)</label>
                  <input className="admin-input" id="em-tEn" value={titleEn} onInput={event => setTitleEn(event.currentTarget.value)} />
                </div>
              </div>
            </div>
            <div className="em-lang-panel" data-lang="zh" style={{ display: activeLang === 'zh' ? '' : 'none' }}>
              <div className="admin-modal-grid">
                <div className="admin-input-group">
                  <label htmlFor="em-tZh">标题 (中文)</label>
                  <input className="admin-input" id="em-tZh" value={titleZh} onInput={event => setTitleZh(event.currentTarget.value)} />
                </div>
              </div>
            </div>
            <div className="admin-modal-grid">
              <div className="admin-input-group">
                <label htmlFor="em-id">ID</label>
                <input className="admin-input" id="em-id" value={id} onInput={event => setId(event.currentTarget.value)} />
              </div>
              <div className="admin-input-group">
                <label htmlFor="em-type">Type</label>
                <select className="admin-input" id="em-type" value={type} onChange={event => setType(event.currentTarget.value as EmbedType)}>
                  {EMBED_TYPES.map(embedType => <option key={embedType} value={embedType}>{embedType}</option>)}
                </select>
              </div>
              <div className="admin-input-group">
                <label htmlFor="em-iframe">Iframe URL</label>
                <input className="admin-input" id="em-iframe" value={iframeUrl} onInput={event => setIframeUrl(event.currentTarget.value)} />
              </div>
              <div className="admin-input-group">
                <label htmlFor="em-ext">External URL</label>
                <input
                  className="admin-input"
                  id="em-ext"
                  value={externalUrl}
                  readOnly={type !== 'generic'}
                  style={{ opacity: type === 'generic' ? 1 : 0.55 }}
                  onInput={event => setExternalUrl(event.currentTarget.value)}
                />
              </div>
              <div className="admin-input-group">
                <label htmlFor="em-w">Width</label>
                <input type="number" className="admin-input" id="em-w" value={width} onInput={event => setWidth(event.currentTarget.value)} />
              </div>
              <div className="admin-input-group">
                <label htmlFor="em-h">Height</label>
                <input type="number" className="admin-input" id="em-h" value={height} onInput={event => setHeight(event.currentTarget.value)} />
              </div>
              <div className="admin-input-group">
                <label>
                  Aspect Ratio <span style={{ fontSize: '0.7rem', color: 'var(--a-text-3)' }} id="em-ar-display">{aspectRatio > 0 ? aspectRatio.toFixed(2) : '?'}</span>
                </label>
                <input type="hidden" id="em-ratio" value={aspectRatio} readOnly />
              </div>
            </div>
          </div>
          <div style={{ flex: '0 0 300px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--a-text-3)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Preview
            </div>
            <div
              id="em-preview"
              style={{
                flex: 1,
                borderRadius: 'var(--a-radius)',
                overflow: 'hidden',
                background: 'var(--a-glass)',
                minHeight: 200,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {safePreviewUrl ? (
                <iframe
                  src={safePreviewUrl}
                  style={{ width: '100%', aspectRatio: String(previewAspectRatio), border: 'none' }}
                  loading="lazy"
                  allowFullScreen
                />
              ) : (
                <span style={{ color: 'var(--a-text-3)', fontSize: '0.8rem' }}>
                  {iframeUrl.trim() ? 'Enter a supported iframe URL' : 'Enter iframe URL to preview'}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="admin-modal-actions">
          <button className="admin-btn admin-btn-secondary" id="em-cancel" type="button" onClick={onClose}>Cancel</button>
          <button className="admin-btn admin-btn-primary" id="em-save" type="button" onClick={() => void saveEmbed()}>
            <i className="fa-solid fa-floppy-disk" /> Save
          </button>
        </div>
      </div>
    </div>
  )
}

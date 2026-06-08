import { useEffect, useMemo, useState, type ReactElement } from 'react'
import { embeds as builtInEmbeds } from '../../data/embeds.ts'
import type { EmbedItem, EmbedType } from '../../data/embeds.ts'
import { getLang } from '../../data/i18n.ts'
import { getSafeEmbedUrl } from '../../utils/embedUrl.ts'
import { downloadAsJSON, getAdminEmbeds, saveAdminEmbeds } from '../data/bridge.ts'
import { showToast } from '../components/Toast.ts'

const TYPES: EmbedType[] = ['youtube', 'bilibili', 'sketchfab', 'generic']

function currentEmbeds(): EmbedItem[] {
  const adminEmbeds = getAdminEmbeds()
  return adminEmbeds.length > 0 ? adminEmbeds : builtInEmbeds
}

function embedTitle(embed: EmbedItem): string {
  return typeof embed.title === 'string' ? embed.title : embed.title.en
}

function shortUrl(url: string): string {
  return `${url.slice(0, 50)}${url.length > 50 ? '...' : ''}`
}

function getAutoExternalUrl(type: EmbedType, iframeUrl: string): string | null {
  if (type === 'youtube') {
    const match = iframeUrl.match(/(?:embed\/|watch\?v=)([a-zA-Z0-9_-]+)/)
    return match ? `https://youtu.be/${match[1]}` : null
  }

  if (type === 'bilibili') {
    const match = iframeUrl.match(/bvid=([a-zA-Z0-9]+)/) || iframeUrl.match(/\/video\/(BV[a-zA-Z0-9]+)/)
    return match ? `https://www.bilibili.com/video/${match[1]}/` : null
  }

  if (type === 'sketchfab') {
    const match = iframeUrl.match(/(?:models\/|embed\/)([a-f0-9]{32})/)
    return match ? `https://sketchfab.com/3d-models/${match[1]}` : null
  }

  return null
}

export function EmbedManagerIsland(): ReactElement {
  const [version, setVersion] = useState(0)
  const [modalId, setModalId] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [newModalNonce, setNewModalNonce] = useState(0)
  const embeds = useMemo(() => currentEmbeds(), [version])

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

  async function deleteEmbed(id: string): Promise<void> {
    if (!window.confirm(`Delete "${id}"?`)) return
    await saveAdminEmbeds(currentEmbeds().filter(embed => embed.id !== id))
    showToast('Embed deleted', 'success')
    refresh()
  }

  function exportEmbeds(): void {
    downloadAsJSON(currentEmbeds(), 'embeds-export.json')
    showToast('Exported', 'success')
  }

  const activeEmbed = modalId ? currentEmbeds().find(embed => embed.id === modalId) ?? null : null
  const isModalOpen = isCreating || !!activeEmbed

  return (
    <div data-react-island="embed-manager">
      <div className="admin-card">
        <div className="admin-card-header">
          <h3><i className="fa-solid fa-code" /> Embedded Media</h3>
          <div className="admin-toolbar">
            <span style={{ fontSize: '0.82rem', color: 'var(--a-text-2)' }}>{embeds.length} embeds</span>
            <button className="admin-btn admin-btn-secondary admin-btn-sm" id="em-export-btn" type="button" onClick={exportEmbeds}>
              <i className="fa-solid fa-download" /> Export
            </button>
            <button className="admin-btn admin-btn-primary admin-btn-sm" id="em-new-btn" type="button" onClick={openNewModal}>
              <i className="fa-solid fa-plus" /> New
            </button>
          </div>
        </div>
        <div className="admin-table-wrap" id="em-table-container">
          {embeds.length === 0 ? (
            <div className="admin-empty-state">
              <i className="fa-solid fa-code" />
              <h3>No embeds yet</h3>
              <p>Add your first embedded media (YouTube, Bilibili, Sketchfab) to showcase videos and 3D models.</p>
              <button className="admin-btn admin-btn-primary" id="em-empty-new-btn" type="button" onClick={openNewModal}>
                <i className="fa-solid fa-plus" /> Create First Embed
              </button>
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Type</th>
                  <th>Title</th>
                  <th>URL</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {embeds.map(embed => (
                  <tr key={embed.id}>
                    <td><code style={{ fontSize: '0.7rem' }}>{embed.id}</code></td>
                    <td>
                      <span style={{ fontSize: '0.68rem', color: 'var(--a-accent)', fontWeight: 600, textTransform: 'uppercase' }}>
                        {embed.type}
                      </span>
                    </td>
                    <td>{embedTitle(embed)}</td>
                    <td><code style={{ fontSize: '0.68rem' }}>{shortUrl(embed.iframeUrl)}</code></td>
                    <td>
                      <button className="admin-btn admin-btn-secondary admin-btn-xs em-edit-btn" type="button" data-id={embed.id} onClick={() => setModalId(embed.id)}>
                        <i className="fa-solid fa-pen" />
                      </button>
                      <button className="admin-btn admin-btn-danger admin-btn-xs em-del-btn" type="button" data-id={embed.id} onClick={() => void deleteEmbed(embed.id)}>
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
        <EmbedModal
          key={activeEmbed?.id ?? `new-${newModalNonce}`}
          existing={activeEmbed}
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

interface EmbedModalProps {
  existing: EmbedItem | null
  onClose: () => void
  onSaved: () => void
}

function EmbedModal({ existing, onClose, onSaved }: EmbedModalProps): ReactElement {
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

    await saveAdminEmbeds(all)
    showToast('Embed saved', 'success')
    onSaved()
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
                  {TYPES.map(embedType => <option key={embedType} value={embedType}>{embedType}</option>)}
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

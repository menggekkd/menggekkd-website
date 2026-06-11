import { useRef, useState, type ReactElement } from 'react'
import { type IProcessLayer } from '../../../site/components/WorkProcessViewIsland.tsx'
import { workProcesses as builtInWorkProcesses } from '../../../data/work-process.ts'
import type { IWorkProcess } from '../../../data/work-process.ts'
import { getLang } from '../../../data/i18n.ts'
import { showToast } from '../../components/Toast.ts'
import { getAdminWorkProcesses, saveAdminWorkProcesses } from '../../data/bridge.ts'
import { createEmptyProcess, normalizeLayerLabel, normalizeLayers, renderPreview } from './helpers.tsx'

interface WorkProcessModalProps {
  existing: IWorkProcess | null
  onClose: () => void
  onSaved: () => void
}

export function WorkProcessModal({ existing, onClose, onSaved }: WorkProcessModalProps): ReactElement {
  const lang = getLang()
  const initialProcess = existing ?? createEmptyProcess()
  const [activeLang, setActiveLang] = useState<'en' | 'zh'>('en')
  const [id, setId] = useState(initialProcess.id)
  const [titleEn, setTitleEn] = useState(typeof initialProcess.title === 'string' ? initialProcess.title : initialProcess.title.en)
  const [titleZh, setTitleZh] = useState(typeof initialProcess.title === 'string' ? initialProcess.title : initialProcess.title.zh)
  const [descriptionEn, setDescriptionEn] = useState(typeof initialProcess.description === 'string' ? initialProcess.description : initialProcess.description.en)
  const [descriptionZh, setDescriptionZh] = useState(typeof initialProcess.description === 'string' ? initialProcess.description : initialProcess.description.zh)
  const [date, setDate] = useState(initialProcess.date)
  const [category, setCategory] = useState<IWorkProcess['category']>(initialProcess.category)
  const [layers, setLayers] = useState<IProcessLayer[]>(() => normalizeLayers(initialProcess.layers))
  const layersRef = useRef(layers)

  function addLayer(): void {
    setLayerState(value => [
      ...value,
      { imageUrl: '', label: { en: '', zh: '' }, zIndex: value.length + 1 },
    ])
  }

  function removeLayer(index: number): void {
    setLayerState(value => value.filter((_, itemIndex) => itemIndex !== index))
  }

  function updateLayer(index: number, updater: (layer: IProcessLayer) => IProcessLayer): void {
    setLayerState(value => value.map((layer, itemIndex) => itemIndex === index ? updater(layer) : layer))
  }

  function setLayerState(updater: (value: IProcessLayer[]) => IProcessLayer[]): void {
    const nextLayers = updater(layersRef.current)
    layersRef.current = nextLayers
    setLayers(nextLayers)
  }

  async function saveProcess(): Promise<void> {
    const updated: IWorkProcess = {
      id,
      title: { en: titleEn, zh: titleZh },
      description: { en: descriptionEn, zh: descriptionZh },
      date,
      category,
      layers: layersRef.current.map((layer, index) => ({
        imageUrl: layer.imageUrl,
        label: typeof layer.label === 'string' ? { en: layer.label, zh: layer.label } : { en: layer.label.en, zh: layer.label.zh },
        zIndex: Number.isFinite(layer.zIndex) ? layer.zIndex : index + 1,
      })),
    }
    const all = getAdminWorkProcesses().length > 0 ? [...getAdminWorkProcesses()] : [...builtInWorkProcesses]
    const index = all.findIndex(process => process.id === updated.id)
    if (index >= 0) all[index] = updated
    else all.unshift(updated)

    try {
      await saveAdminWorkProcesses(all)
      showToast('Saved', 'success')
      onSaved()
    } catch (error) {
      console.error('[WorkProcessManager] Save failed:', error)
      showToast('Save failed', 'error')
    }
  }

  return (
    <div className="admin-modal-overlay" id="wp-overlay" onClick={event => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <div className="admin-modal" style={{ maxWidth: 900 }}>
        <div className="admin-modal-header">
          <h3>{existing ? (lang === 'zh' ? '编辑过程' : 'Edit Process') : (lang === 'zh' ? '新建过程' : 'New Process')}</h3>
          <button className="admin-modal-close" id="wp-close" type="button" onClick={onClose}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        <div className="admin-modal-body" style={{ display: 'flex', gap: 20 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
              <button
                className={`admin-btn admin-btn-sm admin-btn-secondary wp-lang-tab${activeLang === 'en' ? ' active' : ''}`}
                type="button"
                data-lang="en"
                onClick={() => setActiveLang('en')}
              >
                EN
              </button>
              <button
                className={`admin-btn admin-btn-sm admin-btn-secondary wp-lang-tab${activeLang === 'zh' ? ' active' : ''}`}
                type="button"
                data-lang="zh"
                onClick={() => setActiveLang('zh')}
              >
                中文
              </button>
            </div>
            <div className="wp-lang-panel" data-lang="en" style={{ display: activeLang === 'en' ? '' : 'none' }}>
              <div className="admin-input-group">
                <label htmlFor="wp-tEn">Title (EN)</label>
                <input className="admin-input" id="wp-tEn" value={titleEn} onInput={event => setTitleEn(event.currentTarget.value)} />
              </div>
              <div className="admin-input-group">
                <label htmlFor="wp-dEn">Description (EN)</label>
                <textarea className="admin-input" id="wp-dEn" rows={2} value={descriptionEn} onInput={event => setDescriptionEn(event.currentTarget.value)} />
              </div>
            </div>
            <div className="wp-lang-panel" data-lang="zh" style={{ display: activeLang === 'zh' ? '' : 'none' }}>
              <div className="admin-input-group">
                <label htmlFor="wp-tZh">标题 (中文)</label>
                <input className="admin-input" id="wp-tZh" value={titleZh} onInput={event => setTitleZh(event.currentTarget.value)} />
              </div>
              <div className="admin-input-group">
                <label htmlFor="wp-dZh">描述 (中文)</label>
                <textarea className="admin-input" id="wp-dZh" rows={2} value={descriptionZh} onInput={event => setDescriptionZh(event.currentTarget.value)} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <div className="admin-input-group" style={{ flex: 1 }}>
                <label htmlFor="wp-id">ID</label>
                <input className="admin-input" id="wp-id" value={id} onInput={event => setId(event.currentTarget.value)} />
              </div>
              <div className="admin-input-group" style={{ flex: 1 }}>
                <label htmlFor="wp-cat">Category</label>
                <input className="admin-input" id="wp-cat" value={category} onInput={event => setCategory(event.currentTarget.value as IWorkProcess['category'])} />
              </div>
              <div className="admin-input-group" style={{ flex: 1 }}>
                <label htmlFor="wp-date">Date</label>
                <input type="date" className="admin-input" id="wp-date" value={date} onInput={event => setDate(event.currentTarget.value)} />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, marginBottom: 4 }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--a-text-3)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Layers
              </span>
              <button className="admin-btn admin-btn-secondary admin-btn-sm" id="wp-add-layer" type="button" onClick={addLayer}>
                <i className="fa-solid fa-plus" /> Add
              </button>
            </div>
            <div id="wp-layers">
              {layers.map((layer, index) => {
                const label = typeof layer.label === 'string' ? { en: layer.label, zh: layer.label } : layer.label
                return (
                  <div
                    key={`${index}-${layer.zIndex}`}
                    style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 4, padding: '6px 8px', background: 'var(--a-glass)', borderRadius: 'var(--a-radius)' }}
                  >
                    <span style={{ fontSize: '0.7rem', color: 'var(--a-text-3)', minWidth: 20, textAlign: 'center' }}>#{index + 1}</span>
                    <input
                      className="admin-input wp-l-url"
                      value={layer.imageUrl}
                      placeholder="Image URL"
                      style={{ flex: 1, fontSize: '0.8rem' }}
                      onInput={event => {
                        const { value } = event.currentTarget
                        updateLayer(index, item => ({ ...item, imageUrl: value }))
                      }}
                    />
                    <input
                      className="admin-input wp-l-en"
                      value={label.en}
                      placeholder="Label EN"
                      style={{ width: 85, fontSize: '0.8rem' }}
                      onInput={event => {
                        const { value } = event.currentTarget
                        updateLayer(index, item => ({ ...item, label: { ...normalizeLayerLabel(item.label), en: value } }))
                      }}
                    />
                    <input
                      className="admin-input wp-l-zh"
                      value={label.zh}
                      placeholder="Label ZH"
                      style={{ width: 85, fontSize: '0.8rem' }}
                      onInput={event => {
                        const { value } = event.currentTarget
                        updateLayer(index, item => ({ ...item, label: { ...normalizeLayerLabel(item.label), zh: value } }))
                      }}
                    />
                    <input
                      type="number"
                      className="admin-input wp-l-z"
                      value={layer.zIndex}
                      placeholder="Z"
                      style={{ width: 52, fontSize: '0.8rem', textAlign: 'center' }}
                      onInput={event => {
                        const { value } = event.currentTarget
                        updateLayer(index, item => ({ ...item, zIndex: parseInt(value) || index + 1 }))
                      }}
                    />
                    <button className="admin-btn admin-btn-danger admin-btn-xs wp-rm" type="button" title="Remove" onClick={() => removeLayer(index)}>
                      <i className="fa-solid fa-xmark" />
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 280, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--a-text-3)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Preview
            </div>
            <div
              id="wp-preview"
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
              {renderPreview(layers)}
            </div>
          </div>
        </div>
        <div className="admin-modal-actions">
          <button className="admin-btn admin-btn-secondary" id="wp-cancel" type="button" onClick={onClose}>Cancel</button>
          <button className="admin-btn admin-btn-primary" id="wp-save" type="button" onClick={() => void saveProcess()}>
            <i className="fa-solid fa-floppy-disk" /> Save
          </button>
        </div>
      </div>
    </div>
  )
}

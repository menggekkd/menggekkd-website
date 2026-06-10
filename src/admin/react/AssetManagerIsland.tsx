import { useEffect, useRef, useState, type ReactElement } from 'react'
import { deleteAsset as deleteAssetFromAPI, listAssets, saveAsset as saveAssetToAPI } from '../utils/api.ts'
import type { AssetRecord } from '../utils/api.ts'
import { showToast } from '../components/Toast.ts'

function shortUrl(url: string): string {
  return `${url.slice(0, 40)}${url.length > 40 ? '...' : ''}`
}

export function AssetManagerIsland(): ReactElement {
  const [modalName, setModalName] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [assets, setAssets] = useState<AssetRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function loadAssets(): Promise<void> {
      setIsLoading(true)
      try {
        const nextAssets = await listAssets()
        if (active) setAssets(nextAssets)
      } catch (error) {
        console.error('[AssetManager] Load failed:', error)
        if (active) {
          setAssets([])
          showToast('Failed to load assets', 'error')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void loadAssets()

    return () => {
      active = false
    }
  }, [])

  function openModal(name?: string): void {
    setModalName(name ?? null)
    setIsCreating(!name)
  }

  function closeModal(): void {
    setModalName(null)
    setIsCreating(false)
  }

  async function deleteAsset(name: string): Promise<void> {
    if (!window.confirm(`Delete "${name}"?`)) return
    try {
      await deleteAssetFromAPI(name)
      setAssets(value => value.filter(asset => asset.name !== name))
      showToast('Deleted', 'success')
    } catch (error) {
      console.error('[AssetManager] Delete failed:', error)
      showToast('Delete failed', 'error')
    }
  }

  const existing = modalName ? assets.find(asset => asset.name === modalName) ?? null : null
  const isModalOpen = isCreating || !!existing

  return (
    <div data-react-island="asset-manager">
      <div className="admin-card">
        <div className="admin-card-header">
          <h3><i className="fa-solid fa-store" /> Asset Manager</h3>
          <button className="admin-btn admin-btn-primary admin-btn-sm" id="ast-new-btn" type="button" onClick={() => openModal()}>
            <i className="fa-solid fa-plus" /> Add
          </button>
        </div>
        <div id="ast-table">
          {isLoading ? (
            <div className="admin-loading-overlay"><span className="admin-spinner" /></div>
          ) : assets.length === 0 ? (
            <div className="admin-empty-state">
              <i className="fa-solid fa-folder-open" />
              <h3>No assets yet</h3>
              <p>Add assets to organize and manage your media resources.</p>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>URL</th>
                    <th>Updated</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {assets.map(asset => (
                    <tr key={asset.name}>
                      <td><strong>{asset.name}</strong></td>
                      <td>
                        <span style={{ fontSize: '0.68rem', color: 'var(--a-accent)', fontWeight: 600, textTransform: 'uppercase' }}>
                          {asset.type}
                        </span>
                      </td>
                      <td><code style={{ fontSize: '0.68rem' }}>{shortUrl(asset.url)}</code></td>
                      <td>{new Date(asset.updatedAt).toLocaleDateString()}</td>
                      <td>
                        <button className="admin-btn admin-btn-secondary admin-btn-xs ast-edit" type="button" data-name={asset.name} onClick={() => openModal(asset.name)}>
                          <i className="fa-solid fa-pen" />
                        </button>
                        <button className="admin-btn admin-btn-danger admin-btn-xs ast-del" type="button" data-name={asset.name} onClick={() => void deleteAsset(asset.name)}>
                          <i className="fa-solid fa-trash" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {isModalOpen ? (
        <AssetModal
          existing={existing}
          onClose={closeModal}
          onSaved={asset => {
            setAssets(value => {
              const index = value.findIndex(item => item.name === asset.name)
              if (index < 0) return [asset, ...value]
              const next = [...value]
              next[index] = asset
              return next
            })
            closeModal()
          }}
        />
      ) : null}
    </div>
  )
}

interface AssetModalProps {
  existing: AssetRecord | null
  onClose: () => void
  onSaved: (asset: AssetRecord) => void
}

function AssetModal({ existing, onClose, onSaved }: AssetModalProps): ReactElement {
  const [name, setName] = useState(existing?.name ?? '')
  const [type, setType] = useState<AssetRecord['type']>(existing?.type ?? 'image')
  const [url, setUrl] = useState(existing?.url ?? '')
  const nameRef = useRef(name)
  const typeRef = useRef(type)
  const urlRef = useRef(url)

  function setNameValue(value: string): void {
    nameRef.current = value
    setName(value)
  }

  function setTypeValue(value: AssetRecord['type']): void {
    typeRef.current = value
    setType(value)
  }

  function setUrlValue(value: string): void {
    urlRef.current = value
    setUrl(value)
  }

  async function saveAsset(): Promise<void> {
    const cleanName = nameRef.current.trim()
    if (!cleanName) {
      showToast('Name required', 'error')
      return
    }

    try {
      const saved = await saveAssetToAPI({
        id: existing?.id ?? crypto.randomUUID(),
        name: cleanName,
        type: typeRef.current,
        url: urlRef.current,
        meta: existing?.meta ?? {},
        updatedAt: new Date().toISOString(),
      })
      showToast(`Saved "${cleanName}"`, 'success')
      onSaved(saved)
    } catch (error) {
      console.error('[AssetManager] Save failed:', error)
      showToast('Save failed', 'error')
    }
  }

  return (
    <div className="admin-modal-overlay" id="ast-overlay" onClick={event => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <div className="admin-modal">
        <div className="admin-modal-header">
          <h3>{existing ? 'Edit Asset' : 'Add Asset'}</h3>
          <button className="admin-modal-close" id="ast-close" type="button" onClick={onClose}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        <div className="admin-modal-body">
          <div className="admin-input-group">
            <label htmlFor="ast-name">Name</label>
            <input className="admin-input" id="ast-name" value={name} readOnly={!!existing} onInput={event => setNameValue(event.currentTarget.value)} />
          </div>
          <div className="admin-input-group">
            <label htmlFor="ast-type">Type</label>
            <select className="admin-input" id="ast-type" value={type} onChange={event => setTypeValue(event.currentTarget.value as AssetRecord['type'])}>
              <option value="image">Image</option>
              <option value="video">Video</option>
              <option value="model">3D Model</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="admin-input-group">
            <label htmlFor="ast-url">URL</label>
            <input className="admin-input" id="ast-url" value={url} placeholder="https://..." onInput={event => setUrlValue(event.currentTarget.value)} />
          </div>
        </div>
        <div className="admin-modal-actions">
          <button className="admin-btn admin-btn-secondary" id="ast-cancel" type="button" onClick={onClose}>Cancel</button>
          <button className="admin-btn admin-btn-primary" id="ast-save" type="button" onClick={() => void saveAsset()}>
            <i className="fa-solid fa-floppy-disk" /> {existing ? 'Update' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  )
}

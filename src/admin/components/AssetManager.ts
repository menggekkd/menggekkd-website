/**
 * AssetManager — Asset / Resource management page
 */

import { getLocalAssets, saveLocalAsset, deleteLocalAsset } from '../utils/api.ts'
import type { AssetRecord } from '../utils/api.ts'
import { showToast } from './Toast.ts'

export async function renderAssetManager(container: HTMLElement): Promise<void> {
  const assets = getLocalAssets()

  container.innerHTML = `
    <div class="admin-card">
      <div class="admin-card-header">
        <h3>Asset Manager</h3>
        <button class="admin-btn admin-btn-primary admin-btn-sm" id="asset-new-btn">
          <i class="fa-solid fa-plus"></i> Add Asset
        </button>
      </div>

      <div id="asset-table-container">
        ${assets.length === 0
          ? '<div class="admin-empty-state"><i class="fa-solid fa-box-archive"></i><h3>No Assets</h3><p>Add assets to manage your media and resources.</p></div>'
          : renderAssetTable(assets)
        }
      </div>
    </div>

    <div id="asset-modal" style="display:none"></div>
  `

  document.getElementById('asset-new-btn')?.addEventListener('click', () => openAssetModal(container, null))
  document.querySelectorAll('.asset-edit-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const name = btn.getAttribute('data-asset-name')!
      const asset = assets.find(a => a.name === name)
      if (asset) openAssetModal(container, asset)
    })
  })
  document.querySelectorAll('.asset-delete-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const name = btn.getAttribute('data-asset-name')!
      if (!confirm(`Delete asset "${name}"?`)) return
      deleteLocalAsset(name)
      showToast('Asset deleted', 'success')
      renderAssetManager(container)
    })
  })
}

function renderAssetTable(assets: AssetRecord[]): string {
  return `
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead><tr><th>Name</th><th>Type</th><th>URL</th><th>Updated</th><th>Actions</th></tr></thead>
        <tbody>
          ${assets.map(a => `
            <tr>
              <td><strong>${a.name}</strong></td>
              <td><span style="text-transform:uppercase;font-size:0.72rem;color:var(--admin-accent)">${a.type}</span></td>
              <td><code style="font-size:0.75rem">${truncate(a.url, 40)}</code></td>
              <td>${new Date(a.updatedAt).toLocaleDateString()}</td>
              <td>
                <button class="admin-btn admin-btn-secondary admin-btn-sm asset-edit-btn" data-asset-name="${a.name}">
                  <i class="fa-solid fa-pen"></i>
                </button>
                <button class="admin-btn admin-btn-danger admin-btn-sm asset-delete-btn" data-asset-name="${a.name}">
                  <i class="fa-solid fa-trash"></i>
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `
}

function openAssetModal(container: HTMLElement, existing: AssetRecord | null): void {
  const modalDiv = document.getElementById('asset-modal')!
  modalDiv.style.display = 'block'
  modalDiv.innerHTML = `
    <div class="admin-modal-overlay" id="asset-modal-overlay">
      <div class="admin-modal">
        <div class="admin-modal-header">
          <h3>${existing ? 'Edit Asset' : 'Add Asset'}</h3>
          <button class="admin-modal-close" id="asset-modal-close">&times;</button>
        </div>
        <div class="admin-input-group">
          <label>Asset Name</label>
          <input type="text" id="asset-name" class="admin-search-input" style="width:100%"
            value="${existing?.name || ''}" ${existing ? 'readonly' : ''} />
        </div>
        <div class="admin-input-group">
          <label>Type</label>
          <select id="asset-type" class="admin-search-input" style="width:100%">
            <option value="image" ${existing?.type === 'image' ? 'selected' : ''}>Image</option>
            <option value="video" ${existing?.type === 'video' ? 'selected' : ''}>Video</option>
            <option value="model" ${existing?.type === 'model' ? 'selected' : ''}>3D Model</option>
            <option value="other"  ${existing?.type === 'other'  ? 'selected' : ''}>Other</option>
          </select>
        </div>
        <div class="admin-input-group">
          <label>URL / Path</label>
          <input type="text" id="asset-url" class="admin-search-input" style="width:100%"
            value="${existing?.url || ''}" placeholder="https://..." />
        </div>
        <div class="admin-modal-actions">
          <button class="admin-btn admin-btn-secondary" id="asset-modal-cancel">Cancel</button>
          <button class="admin-btn admin-btn-primary" id="asset-modal-save">
            ${existing ? 'Update' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  `

  const close = () => { modalDiv.style.display = 'none' }
  document.getElementById('asset-modal-close')?.addEventListener('click', close)
  document.getElementById('asset-modal-cancel')?.addEventListener('click', close)
  document.getElementById('asset-modal-overlay')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) close()
  })

  document.getElementById('asset-modal-save')?.addEventListener('click', () => {
    const name = (document.getElementById('asset-name') as HTMLInputElement).value.trim()
    const type = (document.getElementById('asset-type') as HTMLSelectElement).value as AssetRecord['type']
    const url = (document.getElementById('asset-url') as HTMLInputElement).value.trim()

    if (!name) { showToast('Name is required', 'error'); return }

    const record: AssetRecord = {
      id: existing?.id || crypto.randomUUID(),
      name,
      type,
      url,
      meta: existing?.meta || {},
      updatedAt: new Date().toISOString(),
    }

    saveLocalAsset(record)
    showToast(`Asset "${name}" saved`, 'success')
    close()
    renderAssetManager(container)
  })
}

function truncate(str: string, len: number): string {
  return str.length > len ? str.slice(0, len) + '...' : str
}

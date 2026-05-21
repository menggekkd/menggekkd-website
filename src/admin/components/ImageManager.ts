/**
 * ImageManager — Image hosting / browsing / uploading
 */

import {
  getLocalImages,
  addLocalImages,
  removeLocalImage,
} from '../utils/api.ts'
import type { ImageRecord } from '../utils/api.ts'
import { showToast } from './Toast.ts'

let selectedImages: Set<string> = new Set()

export async function renderImageManager(container: HTMLElement): Promise<void> {
  container.innerHTML = '<div class="admin-loading-overlay"><span class="admin-spinner"></span> Loading images...</div>'

  const images = getLocalImages()
  selectedImages.clear()

  container.innerHTML = `
    <div class="admin-card">
      <div class="admin-card-header">
        <h3>Image Library</h3>
        <div class="admin-toolbar">
          <span style="font-size:0.82rem;color:var(--admin-text-muted)">${images.length} images</span>
          <button class="admin-btn admin-btn-danger admin-btn-sm" id="img-delete-selected" disabled>
            <i class="fa-solid fa-trash"></i> Delete Selected
          </button>
        </div>
      </div>

      <div class="admin-upload-zone" id="img-upload-zone">
        <i class="fa-solid fa-cloud-arrow-up"></i>
        <p>Drop images here or click to upload</p>
        <p class="upload-hint">Supports: JPG, PNG, WebP, GIF · Max 10MB each</p>
        <input type="file" id="img-file-input" multiple accept="image/*" style="display:none" />
      </div>

      <div id="img-grid" class="admin-image-grid" style="margin-top:16px"></div>

      <div id="img-preview-modal" style="display:none"></div>
    </div>
  `

  const grid = document.getElementById('img-grid')!
  const uploadZone = document.getElementById('img-upload-zone')!
  const fileInput = document.getElementById('img-file-input') as HTMLInputElement
  const deleteBtn = document.getElementById('img-delete-selected') as HTMLButtonElement

  renderImageGrid(grid, images)

  // Upload trigger
  uploadZone.addEventListener('click', () => fileInput.click())
  uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault()
    uploadZone.classList.add('drag-over')
  })
  uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'))
  uploadZone.addEventListener('drop', (e) => {
    e.preventDefault()
    uploadZone.classList.remove('drag-over')
    if (e.dataTransfer?.files) handleUpload(e.dataTransfer.files, grid)
  })

  fileInput.addEventListener('change', () => {
    if (fileInput.files) handleUpload(fileInput.files, grid)
    fileInput.value = ''
  })

  deleteBtn.addEventListener('click', () => {
    if (selectedImages.size === 0) return
    if (!confirm(`Delete ${selectedImages.size} image(s)?`)) return
    selectedImages.forEach(id => removeLocalImage(id))
    showToast(`Deleted ${selectedImages.size} image(s)`, 'success')
    const updated = getLocalImages()
    selectedImages.clear()
    renderImageGrid(grid, updated)
    deleteBtn.disabled = true
  })
}

async function handleUpload(files: FileList, grid: HTMLElement): Promise<void> {
  const records: ImageRecord[] = []

  for (const file of Array.from(files)) {
    if (!file.type.startsWith('image/')) continue
    if (file.size > 10 * 1024 * 1024) {
      showToast(`${file.name} exceeds 10MB limit`, 'error')
      continue
    }

    // Convert to base64 for local storage
    const dataUrl = await fileToDataURL(file)
    records.push({
      id: crypto.randomUUID(),
      filename: file.name,
      url: dataUrl,
      size: file.size,
      uploadedAt: new Date().toISOString(),
    })
  }

  if (records.length > 0) {
    addLocalImages(records)
    showToast(`Uploaded ${records.length} image(s)`, 'success')
    renderImageGrid(grid, getLocalImages())
  }
}

function renderImageGrid(grid: HTMLElement, images: ImageRecord[]): void {
  if (images.length === 0) {
    grid.innerHTML = '<div class="admin-empty-state"><i class="fa-solid fa-images"></i><h3>No images yet</h3><p>Upload images using the drop zone above.</p></div>'
    return
  }

  grid.innerHTML = images.map(img => {
    const isSelected = selectedImages.has(img.id)
    return `
      <div class="admin-image-card${isSelected ? ' selected' : ''}" data-img-id="${img.id}">
        <img src="${img.url}" alt="${img.filename}" loading="lazy" />
        <div class="img-info">
          <div class="img-name" title="${img.filename}">${img.filename}</div>
          <div class="img-meta">
            <span>${formatBytes(img.size)}</span>
            <span>${new Date(img.uploadedAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>
    `
  }).join('')

  // Click to select
  grid.querySelectorAll('.admin-image-card').forEach(card => {
    card.addEventListener('click', () => {
      const id = card.getAttribute('data-img-id')!
      if (selectedImages.has(id)) {
        selectedImages.delete(id)
        card.classList.remove('selected')
      } else {
        selectedImages.add(id)
        card.classList.add('selected')
      }
      const delBtn = document.getElementById('img-delete-selected') as HTMLButtonElement
      if (delBtn) delBtn.disabled = selectedImages.size === 0
    })
  })
}

function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

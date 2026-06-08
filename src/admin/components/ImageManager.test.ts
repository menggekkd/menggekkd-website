// @vitest-environment jsdom

import type { ImageFolder, ImageRecord } from '../utils/api.ts'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderImageManager } from './ImageManager.ts'

const apiMocks = vi.hoisted(() => {
  const state = {
    images: [] as ImageRecord[],
    folders: [] as ImageFolder[],
  }

  return {
    state,
    initImageStore: vi.fn(async () => undefined),
    getCachedImages: vi.fn(() => state.images),
    getCachedFolders: vi.fn(() => state.folders),
    uploadImagesToAPI: vi.fn(async () => [] as ImageRecord[]),
    deleteImageViaAPI: vi.fn(async () => true),
    updateImageViaAPI: vi.fn(async () => true),
    removeLocalImage: vi.fn((id: string) => {
      state.images = state.images.filter(image => image.id !== id)
    }),
    updateLocalImage: vi.fn((id: string, patch: Partial<ImageRecord>) => {
      const image = state.images.find(item => item.id === id)
      if (image) Object.assign(image, patch)
    }),
    moveImagesToFolder: vi.fn((ids: string[], folder: string) => {
      for (const image of state.images) {
        if (!ids.includes(image.id)) continue
        const folders = image.folders || []
        if (folder && !folders.includes(folder)) image.folders = [...folders, folder]
        if (!folder) image.folders = []
      }
    }),
    addLocalFolder: vi.fn((folder: ImageFolder) => {
      state.folders = [...state.folders, folder]
    }),
    removeLocalFolder: vi.fn((id: string) => {
      state.folders = state.folders.filter(folder => folder.id !== id)
    }),
    saveFoldersToAPI: vi.fn(async () => true),
    removeImageFromFolder: vi.fn(async (id: string, folderName: string) => {
      const image = state.images.find(item => item.id === id)
      if (image) image.folders = (image.folders || []).filter(folder => folder !== folderName)
      return true
    }),
    renameFolderViaAPI: vi.fn(async () => true),
  }
})

const toastMocks = vi.hoisted(() => ({
  showToast: vi.fn(),
}))

const lightboxMocks = vi.hoisted(() => ({
  openLightbox: vi.fn(),
}))

const contextMenuMocks = vi.hoisted(() => ({
  show: vi.fn(),
  dismiss: vi.fn(),
  dismissAll: vi.fn(),
}))

vi.mock('../utils/api.ts', () => ({
  initImageStore: apiMocks.initImageStore,
  getCachedImages: apiMocks.getCachedImages,
  getCachedFolders: apiMocks.getCachedFolders,
  uploadImagesToAPI: apiMocks.uploadImagesToAPI,
  deleteImageViaAPI: apiMocks.deleteImageViaAPI,
  updateImageViaAPI: apiMocks.updateImageViaAPI,
  removeLocalImage: apiMocks.removeLocalImage,
  updateLocalImage: apiMocks.updateLocalImage,
  moveImagesToFolder: apiMocks.moveImagesToFolder,
  addLocalFolder: apiMocks.addLocalFolder,
  removeLocalFolder: apiMocks.removeLocalFolder,
  saveFoldersToAPI: apiMocks.saveFoldersToAPI,
  removeImageFromFolder: apiMocks.removeImageFromFolder,
  renameFolderViaAPI: apiMocks.renameFolderViaAPI,
}))

vi.mock('./Toast.ts', () => ({
  showToast: toastMocks.showToast,
}))

vi.mock('../../components/Lightbox.ts', () => ({
  openLightbox: lightboxMocks.openLightbox,
}))

vi.mock('./ContextMenu.ts', () => ({
  createContextMenu: () => contextMenuMocks,
}))

vi.mock('../../data/i18n.ts', () => ({
  getLang: () => 'en',
  getLocalized: (value: string | { en?: string; zh?: string } | undefined) => {
    if (!value) return ''
    return typeof value === 'string' ? value : value.en || value.zh || ''
  },
}))

function makeImage(overrides: Partial<ImageRecord>): ImageRecord {
  return {
    id: overrides.id || 'image-1',
    filename: overrides.filename || 'aurora.webp',
    url: overrides.url || '/uploads/aurora.webp',
    webpUrl: overrides.webpUrl,
    size: overrides.size ?? 2048,
    webpSize: overrides.webpSize,
    width: overrides.width ?? 1200,
    height: overrides.height ?? 800,
    aspectRatio: overrides.aspectRatio ?? 1.5,
    uploadedAt: overrides.uploadedAt || '2026-01-02T03:04:05.000Z',
    folders: overrides.folders || [],
    tags: overrides.tags || [],
    alt: overrides.alt,
    description: overrides.description,
  }
}

function click(element: Element | null): void {
  expect(element).toBeInstanceOf(HTMLElement)
  ;(element as HTMLElement).click()
}

function setInput(selector: string, value: string): void {
  const input = document.querySelector<HTMLInputElement>(selector)
  expect(input).toBeInstanceOf(HTMLElement)
  input!.value = value
  input!.dispatchEvent(new Event('input', { bubbles: true }))
}

async function waitFor(predicate: () => boolean): Promise<void> {
  for (let i = 0; i < 30; i += 1) {
    if (predicate()) return
    await new Promise(resolve => setTimeout(resolve, 10))
  }

  expect(predicate()).toBe(true)
}

describe('renderImageManager React island compatibility', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    apiMocks.state.images = [
      makeImage({
        id: 'img-aurora',
        filename: 'aurora-sky.webp',
        folders: ['Nature'],
        tags: ['sky'],
        alt: { en: 'Aurora sky', zh: '' },
      }),
      makeImage({
        id: 'img-city',
        filename: 'city-night.webp',
        folders: ['Urban'],
        tags: ['street'],
        alt: { en: 'City lights', zh: '' },
      }),
    ]
    apiMocks.state.folders = [
      { id: 'folder-nature', name: 'Nature', parentId: null, createdAt: '2026-01-01T00:00:00.000Z' },
      { id: 'folder-urban', name: 'Urban', parentId: null, createdAt: '2026-01-01T00:00:00.000Z' },
    ]
    apiMocks.initImageStore.mockClear()
    apiMocks.getCachedImages.mockClear()
    apiMocks.getCachedFolders.mockClear()
    apiMocks.uploadImagesToAPI.mockClear()
    apiMocks.deleteImageViaAPI.mockClear()
    apiMocks.updateImageViaAPI.mockClear()
    apiMocks.removeLocalImage.mockClear()
    apiMocks.updateLocalImage.mockClear()
    apiMocks.moveImagesToFolder.mockClear()
    apiMocks.addLocalFolder.mockClear()
    apiMocks.removeLocalFolder.mockClear()
    apiMocks.saveFoldersToAPI.mockClear()
    apiMocks.removeImageFromFolder.mockClear()
    apiMocks.renameFolderViaAPI.mockClear()
    toastMocks.showToast.mockClear()
    lightboxMocks.openLightbox.mockClear()
    contextMenuMocks.show.mockClear()
    vi.stubGlobal('crypto', {
      randomUUID: () => 'folder-test-id',
    })
  })

  it('mounts an image manager island through the existing renderer contract', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderImageManager(container)
    await waitFor(() => container.querySelector('[data-react-island="image-manager"]') !== null)

    expect(apiMocks.initImageStore).toHaveBeenCalledTimes(1)
    expect(container.textContent).toContain('Image Library')
    expect(container.textContent).toContain('Folders')
    expect(container.textContent).toContain('aurora-sky.webp')
    expect(container.textContent).toContain('2 images')
    expect(container.querySelector('#im-upload-btn')).toBeInstanceOf(HTMLButtonElement)
  })

  it('filters images with search and can switch to list view', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderImageManager(container)
    await waitFor(() => container.querySelector('#im-search') !== null)

    setInput('#im-search', 'city')
    await waitFor(() => !container.textContent?.includes('aurora-sky.webp'))

    expect(container.textContent).toContain('city-night.webp')
    expect(container.textContent).toContain('1 images')

    click(container.querySelector('#im-view-list'))
    await waitFor(() => container.querySelector('.admin-table') !== null)

    expect(container.querySelector('.admin-image-grid')).toBeNull()
    expect(container.textContent).toContain('Dimensions')
  })

  it('selects an image from the grid and shows the batch bar', async () => {
    const container = document.createElement('section')
    document.body.appendChild(container)

    await renderImageManager(container)
    await waitFor(() => container.querySelector('.admin-image-card-check') !== null)
    click(container.querySelector('.admin-image-card-check'))
    await waitFor(() => container.textContent?.includes('1 selected') ?? false)

    expect(container.querySelector('.admin-image-card.selected')).toBeInstanceOf(HTMLElement)
    expect(container.querySelector<HTMLElement>('#im-batch')?.style.display).toBe('flex')
  })
})

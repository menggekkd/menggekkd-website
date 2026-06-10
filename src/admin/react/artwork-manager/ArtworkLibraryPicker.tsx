import { useMemo, useState, type ReactElement } from 'react'
import { getLang } from '../../../data/i18n.ts'
import { getLocalFolders, getLocalImages } from '../../utils/api.ts'
import type { ImageRecord } from '../../utils/api.ts'
import { formatSize } from './helpers.ts'

interface ArtworkLibraryPickerProps {
  onSelect: (url: string) => void
  onClose: () => void
}

export function ArtworkLibraryPicker({ onSelect, onClose }: ArtworkLibraryPickerProps): ReactElement {
  const lang = getLang()
  const [folder, setFolder] = useState('')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [search, setSearch] = useState('')
  const [folderSearch, setFolderSearch] = useState('')
  const images = useMemo(() => getLocalImages(), [])
  const folders = useMemo(() => getLocalFolders(), [])
  const filteredFolders = folders.filter(item => !folderSearch || item.name.toLowerCase().includes(folderSearch.toLowerCase()))
  const folderImages = folder ? images.filter(image => (image.folders || []).includes(folder)) : images
  const filteredImages = folderImages.filter(image => {
    const query = search.trim().toLowerCase()
    if (!query) return true
    return image.filename.toLowerCase().includes(query) || (image.tags || []).some(tag => tag.toLowerCase().includes(query))
  })

  return (
    <div className="admin-modal-overlay" id="aw-picker-overlay" onClick={event => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <div className="admin-modal" style={{ maxWidth: 820, width: '95%' }}>
        <div className="admin-modal-header">
          <h3><i className="fa-solid fa-images" /> {lang === 'zh' ? '从图库选择' : 'Pick from Library'}</h3>
          <button className="admin-modal-close" id="aw-picker-close-modal" type="button" onClick={onClose}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
        <div className="admin-modal-body" style={{ display: 'flex', flexDirection: 'row', gap: 16 }}>
          <div style={{ width: 155, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div className="admin-search-wrap" style={{ width: '100%', marginBottom: 4 }}>
              <i className="fa-solid fa-magnifying-glass" />
              <input
                className="admin-search-input"
                id="aw-picker-folder-search"
                type="text"
                placeholder={lang === 'zh' ? '筛选文件夹...' : 'Filter folders...'}
                style={{ width: '100%' }}
                value={folderSearch}
                onInput={event => setFolderSearch(event.currentTarget.value)}
              />
            </div>
            <div id="aw-picker-folders" style={{ display: 'flex', flexDirection: 'column', gap: 2, overflowY: 'auto', maxHeight: 320 }}>
              <FolderItem active={folder === ''} name={lang === 'zh' ? '全部' : 'All'} count={images.length} icon="fa-solid fa-folder-open" onClick={() => setFolder('')} />
              {filteredFolders.map(item => (
                <FolderItem
                  key={item.name}
                  active={folder === item.name}
                  name={item.name}
                  count={images.filter(image => (image.folders || []).includes(item.name)).length}
                  icon="fa-solid fa-folder"
                  onClick={() => setFolder(item.name)}
                />
              ))}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="admin-search-wrap" style={{ flex: 1 }}>
                <i className="fa-solid fa-magnifying-glass" />
                <input
                  className="admin-search-input"
                  id="aw-picker-search"
                  type="text"
                  placeholder={lang === 'zh' ? '搜索图片...' : 'Search images...'}
                  style={{ width: '100%' }}
                  value={search}
                  onInput={event => setSearch(event.currentTarget.value)}
                />
              </div>
              <button className={`admin-btn-icon${view === 'grid' ? ' active' : ''}`} id="aw-picker-grid-btn" type="button" title="Grid" onClick={() => setView('grid')}>
                <i className="fa-solid fa-table-cells" />
              </button>
              <button className={`admin-btn-icon${view === 'list' ? ' active' : ''}`} id="aw-picker-list-btn" type="button" title="List" onClick={() => setView('list')}>
                <i className="fa-solid fa-list" />
              </button>
            </div>
            <div id="aw-picker-grid" className={view === 'grid' ? 'admin-image-grid' : ''} style={{ minHeight: 200, maxHeight: 340, overflowY: 'auto' }}>
              <PickerImages images={filteredImages} view={view} onSelect={onSelect} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

interface FolderItemProps {
  active: boolean
  name: string
  count: number
  icon: string
  onClick: () => void
}

function FolderItem({ active, name, count, icon, onClick }: FolderItemProps): ReactElement {
  return (
    <div className={`admin-im-folder-item ${active ? 'active' : ''}`} data-folder={name} style={{ cursor: 'pointer' }} onClick={onClick}>
      <i className={icon} />
      <span>{name}</span>
      <span className="admin-im-folder-count">{count}</span>
    </div>
  )
}

interface PickerImagesProps {
  images: ImageRecord[]
  view: 'grid' | 'list'
  onSelect: (url: string) => void
}

function PickerImages({ images, view, onSelect }: PickerImagesProps): ReactElement {
  const lang = getLang()
  if (images.length === 0) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: 'var(--a-text-3)', fontSize: '0.84rem' }}>
        {lang === 'zh' ? '无匹配图片' : 'No matching images'}
      </div>
    )
  }

  if (view === 'list') {
    return (
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Preview</th>
              <th>Name</th>
              <th>Size</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {images.map(image => {
              const imageUrl = image.webpUrl || image.url
              return (
                <tr className="aw-picker-row" key={image.id} data-url={imageUrl} data-thumb={imageUrl} style={{ cursor: 'pointer' }} onClick={() => onSelect(imageUrl)}>
                  <td><img src={imageUrl} alt="" className="admin-im-table-thumb" loading="lazy" /></td>
                  <td>{image.filename}</td>
                  <td className="col-mono">{formatSize(image.webpSize || image.size)}</td>
                  <td className="col-mono">{new Date(image.uploadedAt).toLocaleDateString()}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <>
      {images.map(image => {
        const imageUrl = image.webpUrl || image.url
        return (
          <div className="admin-image-card aw-picker-card" key={image.id} data-url={imageUrl} title={image.filename} style={{ cursor: 'pointer' }} onClick={() => onSelect(imageUrl)}>
            <img src={imageUrl} alt="" loading="lazy" />
            <div className="img-info"><div className="img-name">{image.filename}</div></div>
          </div>
        )
      })}
    </>
  )
}

import { type ReactElement } from 'react'
import { getLocalized } from '../../../data/i18n.ts'
import type { ImageRecord } from '../../utils/api.ts'
import { formatAspect, formatSize, imageUrl } from './helpers.ts'

interface ImageGridProps {
  images: ImageRecord[]
  selectedIds: Set<string>
  onToggle: (id: string) => void
  onOpen: (image: ImageRecord) => void
  onContextMenu: (x: number, y: number, id: string) => void
}

export function ImageGrid({ images, selectedIds, onToggle, onOpen, onContextMenu }: ImageGridProps): ReactElement {
  return (
    <div className="admin-image-grid">
      {images.map(image => (
        <div
          className={`admin-image-card ${selectedIds.has(image.id) ? 'selected' : ''}`}
          data-id={image.id}
          key={image.id}
          onClick={event => {
            if ((event.target as HTMLElement).closest('.admin-image-card-check')) {
              onToggle(image.id)
              return
            }
            if (selectedIds.size > 0) onToggle(image.id)
            else onOpen(image)
          }}
          onDoubleClick={event => {
            event.preventDefault()
            onOpen(image)
          }}
          onContextMenu={event => {
            event.preventDefault()
            onContextMenu(event.clientX, event.clientY, image.id)
          }}
        >
          <div className="admin-image-card-check"><i className="fa-solid fa-circle-check" /></div>
          <div className="admin-image-card-img-wrap">
            <img src={imageUrl(image)} alt={getLocalized(image.alt || '') || image.filename} loading="lazy" />
          </div>
          <div className="img-info">
            <div className="img-name" title={image.filename}>{image.filename}</div>
            {(image.folders || []).length > 0 ? (
              <div className="img-folders">
                {(image.folders || []).slice(0, 3).map(folder => (
                  <span className="admin-im-folder-badge" title={folder} key={folder}>{folder.length > 10 ? `${folder.slice(0, 10)}...` : folder}</span>
                ))}
                {(image.folders || []).length > 3 ? <span className="admin-im-folder-badge">+{(image.folders || []).length - 3}</span> : null}
              </div>
            ) : null}
            <div className="img-meta">
              <span>{formatSize(image.webpSize || image.size)}</span>
              <span>{formatAspect(image)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

import { type ReactElement } from 'react'
import type { ImageRecord } from '../../utils/api.ts'
import { formatSize, imageUrl } from './helpers.ts'

interface ImageListProps {
  images: ImageRecord[]
  selectedIds: Set<string>
  onToggle: (id: string) => void
  onToggleAll: (ids: string[]) => void
  onOpen: (image: ImageRecord) => void
  onContextMenu: (x: number, y: number, id: string) => void
}

export function ImageList({ images, selectedIds, onToggle, onToggleAll, onOpen, onContextMenu }: ImageListProps): ReactElement {
  const allSelected = images.length > 0 && images.every(image => selectedIds.has(image.id))
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th style={{ width: 40, textAlign: 'center' }}>
              <div className={`admin-table-check ${allSelected ? 'checked' : ''}`} id="im-select-all" onClick={event => {
                event.stopPropagation()
                onToggleAll(images.map(image => image.id))
              }}>
                <i className="fa-solid fa-circle-check" />
              </div>
            </th>
            <th>Preview</th>
            <th>Name</th>
            <th>Dimensions</th>
            <th>Size</th>
            <th>Date</th>
            <th>Folders</th>
          </tr>
        </thead>
        <tbody>
          {images.map(image => (
            <tr
              className={selectedIds.has(image.id) ? 'selected' : ''}
              data-id={image.id}
              key={image.id}
              onClick={event => {
                if ((event.target as HTMLElement).closest('.admin-table-check')) return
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
              <td style={{ textAlign: 'center' }}>
                <div className={`admin-table-check ${selectedIds.has(image.id) ? 'checked' : ''}`} data-id={image.id} onClick={event => {
                  event.stopPropagation()
                  onToggle(image.id)
                }}>
                  <i className="fa-solid fa-circle-check" />
                </div>
              </td>
              <td><img src={imageUrl(image)} alt="" className="admin-im-table-thumb" loading="lazy" /></td>
              <td title={image.filename}>{image.filename}</td>
              <td className="col-mono">{image.width || '?'}x{image.height || '?'}</td>
              <td className="col-mono">{formatSize(image.webpSize || image.size)}</td>
              <td className="col-mono">{new Date(image.uploadedAt).toLocaleDateString()}</td>
              <td>{(image.folders || []).map(folder => <span className="admin-im-folder-badge" key={folder}>{folder}</span>)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

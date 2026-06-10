import { type ReactElement } from 'react'
import type { Artwork } from '../../../data/artworks.ts'
import { CATEGORIES } from './helpers.ts'

interface ArtworkMetadataFieldsProps {
  aspectRatio: string
  category: Artwork['category']
  date: string
  id: string
  lang: string
  thumbnail: string
  onSetAspectRatio: (value: string) => void
  onSetCategory: (value: Artwork['category']) => void
  onSetDate: (value: string) => void
  onSetId: (value: string) => void
  onSetThumbnail: (value: string) => void
}

export function ArtworkMetadataFields({
  aspectRatio,
  category,
  date,
  id,
  lang,
  thumbnail,
  onSetAspectRatio,
  onSetCategory,
  onSetDate,
  onSetId,
  onSetThumbnail,
}: ArtworkMetadataFieldsProps): ReactElement {
  return (
    <div className="admin-modal-grid">
      <div className="admin-input-group">
        <label htmlFor="aw-id">ID</label>
        <input className="admin-input" id="aw-id" value={id} onInput={event => onSetId(event.currentTarget.value)} />
      </div>
      <div className="admin-input-group">
        <label htmlFor="aw-cat">{lang === 'zh' ? '分类' : 'Category'}</label>
        <select className="admin-input" id="aw-cat" value={category} onChange={event => onSetCategory(event.currentTarget.value as Artwork['category'])}>
          {CATEGORIES.map(item => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>
      <div className="admin-input-group">
        <label htmlFor="aw-thumb">Thumbnail URL</label>
        <input className="admin-input" id="aw-thumb" value={thumbnail} onInput={event => onSetThumbnail(event.currentTarget.value)} />
      </div>
      <div className="admin-input-group">
        <label htmlFor="aw-date">Date</label>
        <input type="date" className="admin-input" id="aw-date" value={date} onInput={event => onSetDate(event.currentTarget.value)} />
      </div>
      <div className="admin-input-group">
        <label htmlFor="aw-ratio">Aspect Ratio</label>
        <input type="number" step="0.01" className="admin-input" id="aw-ratio" value={aspectRatio} onInput={event => onSetAspectRatio(event.currentTarget.value)} />
      </div>
    </div>
  )
}

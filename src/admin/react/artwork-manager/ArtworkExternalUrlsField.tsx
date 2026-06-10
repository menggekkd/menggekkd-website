import { type ReactElement } from 'react'

interface ArtworkExternalUrlsFieldProps {
  externalUrls: string[]
  lang: string
  onAdd: () => void
  onRemove: (index: number) => void
  onUpdate: (index: number, value: string) => void
}

export function ArtworkExternalUrlsField({
  externalUrls,
  lang,
  onAdd,
  onRemove,
  onUpdate,
}: ArtworkExternalUrlsFieldProps): ReactElement {
  return (
    <div className="admin-input-group" style={{ marginTop: 4 }}>
      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span>External URLs</span>
        <button className="admin-btn admin-btn-xs admin-btn-secondary" id="aw-ext-add" type="button" onClick={onAdd}>
          <i className="fa-solid fa-plus" />
        </button>
      </label>
      <div id="aw-ext-list" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {externalUrls.map((externalUrl, index) => (
          <div className="aw-ext-row" key={index} style={{ display: 'flex', gap: 6 }}>
            <input
              className="admin-input aw-ext-input"
              value={externalUrl}
              placeholder="https://..."
              style={{ flex: 1 }}
              onInput={event => onUpdate(index, event.currentTarget.value)}
            />
            <button
              className="admin-btn admin-btn-danger admin-btn-xs aw-ext-remove"
              type="button"
              title={lang === 'zh' ? '移除' : 'Remove'}
              onClick={() => onRemove(index)}
            >
              <i className="fa-solid fa-minus" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

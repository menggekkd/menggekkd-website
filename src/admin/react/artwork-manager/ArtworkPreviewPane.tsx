import { type ReactElement } from 'react'

interface ArtworkPreviewPaneProps {
  url: string
  onPreview: () => void
}

export function ArtworkPreviewPane({ url, onPreview }: ArtworkPreviewPaneProps): ReactElement {
  return (
    <div style={{ flex: '0 0 260px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--a-text-3)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        Preview
      </div>
      <div
        id="aw-preview"
        style={{
          flex: 1,
          borderRadius: 'var(--a-radius)',
          overflow: 'hidden',
          background: 'var(--a-glass)',
          minHeight: 200,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: url ? 'pointer' : 'default',
        }}
        onClick={onPreview}
      >
        {url ? (
          <img
            src={url}
            style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
            onError={event => {
              event.currentTarget.style.display = 'none'
            }}
            title="Click to open lightbox"
            alt=""
          />
        ) : (
          <span style={{ color: 'var(--a-text-3)', fontSize: '0.8rem' }}>Enter image URL to preview</span>
        )}
      </div>
    </div>
  )
}

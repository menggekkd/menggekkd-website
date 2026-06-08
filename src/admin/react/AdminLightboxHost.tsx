import { useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactElement, type Ref } from 'react'
import { flushSync } from 'react-dom'
import { getLocalized } from '../../data/i18n.ts'
import type { ImageRecord } from '../utils/api.ts'

interface LightboxModel {
  images: ImageRecord[]
  index: number
}

export interface AdminLightboxHostHandle {
  open: (images: ImageRecord[], startId: string) => void
}

interface AdminLightboxHostProps {
  ref?: Ref<AdminLightboxHostHandle>
}

function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const base = 1024
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.floor(Math.log(bytes) / Math.log(base))
  return `${parseFloat((bytes / Math.pow(base, index)).toFixed(1))} ${units[index]}`
}

function imageUrl(image: ImageRecord): string {
  return image.webpUrl || image.url
}

export function AdminLightboxHost({ ref }: AdminLightboxHostProps): ReactElement {
  const [model, setModel] = useState<LightboxModel | null>(null)
  const [scale, setScale] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const dragRef = useRef<{
    dragging: boolean
    dragStartX: number
    dragStartY: number
    panStartX: number
    panStartY: number
  }>({ dragging: false, dragStartX: 0, dragStartY: 0, panStartX: 0, panStartY: 0 })

  function resetView(): void {
    setScale(1)
    setPan({ x: 0, y: 0 })
  }

  function close(): void {
    setModel(null)
    resetView()
  }

  function navigate(direction: number): void {
    setModel(value => {
      if (!value) return value
      return {
        ...value,
        index: (value.index + direction + value.images.length) % value.images.length,
      }
    })
    resetView()
  }

  function zoom(delta: number): void {
    setScale(value => {
      const next = Math.max(0.25, Math.min(5, value + delta))
      if (next <= 1) setPan({ x: 0, y: 0 })
      return next
    })
  }

  useImperativeHandle(ref, () => ({
    open(images, startId) {
      const index = images.findIndex(image => image.id === startId)
      if (index < 0) return
      setModel({ images, index })
      resetView()
    },
  }))

  useEffect(() => {
    if (!model) return undefined
    document.body.style.overflow = 'hidden'

    function onKey(event: KeyboardEvent): void {
      switch (event.key) {
        case 'Escape': flushSync(close); break
        case 'ArrowLeft': flushSync(() => navigate(-1)); break
        case 'ArrowRight': flushSync(() => navigate(1)); break
        case '+':
        case '=':
          flushSync(() => zoom(0.25))
          break
        case '-':
          flushSync(() => zoom(-0.25))
          break
        case '0':
          flushSync(resetView)
          break
      }
    }

    function onMouseMove(event: MouseEvent): void {
      const drag = dragRef.current
      if (!drag.dragging) return
      setPan({
        x: drag.panStartX + (event.clientX - drag.dragStartX),
        y: drag.panStartY + (event.clientY - drag.dragStartY),
      })
    }

    function onMouseUp(): void {
      dragRef.current.dragging = false
    }

    document.addEventListener('keydown', onKey)
    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('mouseup', onMouseUp)

    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseup', onMouseUp)
    }
  }, [model])

  const image = useMemo(() => model?.images[model.index] ?? null, [model])

  if (!model || !image) {
    return <div data-react-island="admin-lightbox" />
  }

  return (
    <div data-react-island="admin-lightbox" className="admin-lightbox">
      <div className="admin-lightbox-bg" onClick={() => flushSync(close)} />
      <button className="admin-lightbox-close" type="button" onClick={() => flushSync(close)}><i className="fa-solid fa-xmark" /></button>
      <button className="admin-lightbox-prev" type="button" style={{ display: model.images.length > 1 ? '' : 'none' }} onClick={() => flushSync(() => navigate(-1))}>
        <i className="fa-solid fa-chevron-left" />
      </button>
      <button className="admin-lightbox-next" type="button" style={{ display: model.images.length > 1 ? '' : 'none' }} onClick={() => flushSync(() => navigate(1))}>
        <i className="fa-solid fa-chevron-right" />
      </button>
      <div
        className="admin-lightbox-img-wrap"
        onWheel={event => {
          event.preventDefault()
          flushSync(() => zoom(event.deltaY < 0 ? 0.1 : -0.1))
        }}
      >
        <img
          src={imageUrl(image)}
          alt={getLocalized(image.alt || '') || image.filename}
          draggable={false}
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
            cursor: scale > 1 ? 'grab' : 'default',
          }}
          onMouseDown={event => {
            if (scale <= 1) return
            dragRef.current = {
              dragging: true,
              dragStartX: event.clientX,
              dragStartY: event.clientY,
              panStartX: pan.x,
              panStartY: pan.y,
            }
            event.preventDefault()
          }}
        />
      </div>
      <div className="admin-lightbox-info">
        <div className="alb-info-name">{image.filename}</div>
        {image.alt ? <div className="alb-info-alt">{getLocalized(image.alt)}</div> : null}
        {image.description ? <div className="alb-info-desc">{getLocalized(image.description)}</div> : null}
        {image.tags?.length ? (
          <div className="alb-info-tags">{image.tags.map(tag => <span className="alb-tag" key={tag}>#{tag}</span>)}</div>
        ) : null}
        <div className="alb-info-dims">
          {image.width || '?'} x {image.height || '?'} - {image.aspectRatio ? image.aspectRatio.toFixed(2) : '?'}:1 - {formatSize(image.webpSize || image.size)}
        </div>
      </div>
      <div className="admin-lightbox-counter">{model.index + 1} / {model.images.length}</div>
      <div className="admin-lightbox-toolbar">
        <button title="Zoom in" id="alb-zoomin" type="button" onClick={() => flushSync(() => zoom(0.25))}><i className="fa-solid fa-magnifying-glass-plus" /></button>
        <button title="Zoom out" id="alb-zoomout" type="button" onClick={() => flushSync(() => zoom(-0.25))}><i className="fa-solid fa-magnifying-glass-minus" /></button>
        <button title="Reset" id="alb-reset" type="button" onClick={() => flushSync(resetView)}><i className="fa-solid fa-arrows-to-dot" /></button>
        <button title="Copy URL" id="alb-copy" type="button" onClick={() => navigator.clipboard.writeText(imageUrl(image)).catch(() => {})}>
          <i className="fa-solid fa-copy" />
        </button>
      </div>
    </div>
  )
}

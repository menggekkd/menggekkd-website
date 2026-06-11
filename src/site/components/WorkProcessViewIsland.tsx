import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactElement } from 'react'
import { getLocalized } from '../../data/i18n.ts'
import type { IProcessLayer } from '../../shared/contracts/portfolio.ts'

export type { IProcessLayer } from '../../shared/contracts/portfolio.ts'

export interface WorkProcessViewIslandProps {
  layers: IProcessLayer[]
  onLayerClick?: (clicked: IProcessLayer, all: IProcessLayer[]) => void
}

const THUMB_R = 15

function getStep(layerCount: number): number {
  return 100 / Math.max(1, layerCount - 1)
}

function clampValue(value: number): number {
  return Math.max(0, Math.min(100, value))
}

function getCurrentLayer(layers: IProcessLayer[], value: number): IProcessLayer {
  const n = layers.length
  let index = Math.floor(value / (100 / n))
  if (index >= n) index = n - 1
  return layers[index]
}

function getLayerOpacity(index: number, layerCount: number, value: number): number {
  const step = layerCount > 1 ? 100 / (layerCount - 1) : 100
  const min = step * (index - 1)
  const max = step * index

  if (value < min) return 0
  if (value >= min && value <= max) {
    return step === 0 ? 1 : Math.round(((value - min) / step) * 1000) / 1000
  }
  return 1
}

function getSliderPercent(trackWidth: number, value: number): number {
  if (trackWidth <= 0) return value

  const px = THUMB_R + (value / 100) * (trackWidth - 2 * THUMB_R)
  return (px / trackWidth) * 100
}

export function WorkProcessViewIsland({ layers, onLayerClick }: WorkProcessViewIslandProps): ReactElement | null {
  const sorted = useMemo(() => [...layers].sort((a, b) => a.zIndex - b.zIndex), [layers])
  const trackRef = useRef<HTMLDivElement>(null)
  const pointerDownXRef = useRef(0)
  const clickSuppressedRef = useRef(false)
  const [value, setValue] = useState(100)
  const [isDragging, setIsDragging] = useState(false)
  const [trackWidth, setTrackWidth] = useState(0)

  useEffect(() => {
    setValue(100)
  }, [sorted])

  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      setTrackWidth(trackRef.current?.clientWidth ?? 0)
    })

    return () => {
      cancelAnimationFrame(frame)
    }
  }, [sorted])

  if (!sorted.length) return null

  const currentLayer = getCurrentLayer(sorted, value)
  const roundedValue = Math.round(value)
  const sliderPercent = getSliderPercent(trackWidth, value)

  function setClampedValue(nextValue: number): void {
    setValue(clampValue(nextValue))
  }

  function getValueFromPointer(event: PointerEvent<HTMLDivElement>): number {
    const rect = event.currentTarget.getBoundingClientRect()
    const usable = rect.width - 2 * THUMB_R
    if (usable <= 0) return 0

    const relativeX = event.clientX - rect.left - THUMB_R
    return clampValue((relativeX / usable) * 100)
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>): void {
    event.preventDefault()
    event.stopPropagation()
    pointerDownXRef.current = event.clientX
    clickSuppressedRef.current = false
    setIsDragging(true)
    event.currentTarget.setPointerCapture(event.pointerId)
    setClampedValue(getValueFromPointer(event))
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>): void {
    if (!isDragging) return

    event.preventDefault()
    if (Math.abs(event.clientX - pointerDownXRef.current) > 5) {
      clickSuppressedRef.current = true
    }
    setClampedValue(getValueFromPointer(event))
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>): void {
    if (!isDragging) return

    setIsDragging(false)
    event.currentTarget.releasePointerCapture(event.pointerId)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const step = getStep(sorted.length)
    if (event.key === 'ArrowRight') {
      setClampedValue(value + step)
    }
    if (event.key === 'ArrowLeft') {
      setClampedValue(value - step)
    }
  }

  function handleRootClick(event: MouseEvent<HTMLDivElement>): void {
    if (!onLayerClick) return
    if ((event.target as Element).closest('.ewp-track')) return
    if (clickSuppressedRef.current) return

    onLayerClick(currentLayer, sorted)
  }

  return (
    <div className={`embed-work-process${isDragging ? ' ewp-is-dragging' : ''}`} onClick={handleRootClick}>
      {sorted.map((layer, index) => (
        <div
          className="ewp-layer"
          key={`${layer.imageUrl}-${layer.zIndex}`}
          style={{
            opacity: getLayerOpacity(index, sorted.length, value),
            zIndex: layer.zIndex,
          }}
        >
          <img
            alt={getLocalized(layer.label)}
            decoding="async"
            draggable={false}
            loading="lazy"
            src={layer.imageUrl}
          />
        </div>
      ))}

      <div className="ewp-icon" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M185 15C185 6.71574 191.716 0 200 0C208.284 0 215 6.71573 215 15V385 C215 393.284 208.284 400 200 400C191.716 400 185 393.284 185 385V15Z" fill="#EEE" />
          <path d="M271 50C259.799 50 254.198 50 249.92 52.18C246.157 54.097 243.097 57.157 241.18 60.92C239 65.198 239 70.799 239 82V139.835C239 145.627 239.289 147.51 239.289 147.51C239.545 149.183 239.971 150.825 240.559 152.411C241.221 154.197 242.158 155.885 244.034 159.261L332.286 318.115C334.458 322.025 335.544 323.98 335.358 325.58C335.194 326.976 334.451 328.239 333.31 329.06C332.002 330 329.766 330 325.293 330H249C243.477 330 239 334.477 239 340C239 345.523 243.477 350 249 350H352C366.701 350 374.971 350 381.108 347.809C389.265 343.854 393.854 339.265 396.73 333.62C400 327.202 400 318.802 400 302V98C400 81.198 400 72.798 396.73 66.38C393.854 60.735 389.265 56.146 383.62 53.27C377.202 50 368.802 50 352 50H271Z" fill="#EEE" />
          <path d="M151 350C156.523 350 161 345.523 161 340V181.073C161 171.964 161 167.41 159.518 165.943C158.24 164.677 156.382 164.196 154.65 164.681C152.642 165.244 150.43 169.226 146.007 177.188L67.4784 318.539C65.4606 322.171 64.4517 323.987 63.1026 325.391C61.195 327.377 58.7776 328.8 56.1154 329.503C54.2325 330 52.155 330 48 330C39.2692 330 33.924 329.984 29.9248 329.657C24.2319 329.192 20.8409 326.172 20.3428 320.075C20.016 316.076 20 310.731 20 302V98C20 89.269 20.016 83.924 20.3428 79.9248C20.8397 73.843 24.1454 70.815 29.9248 70.3428C33.924 70.016 39.269 70 48 70H151C156.523 70 161 65.523 161 60C161 54.477 156.523 50 151 50H47.9958C31.197 50 22.797 50 16.38 53.27C10.572 56.314 5.855 61.082 2.973 66.988C0 73.331 0 81.724 0 98V302C0 318.799 0 327.203 3.27 333.62C6.311 339.423 11.098 344.153 16.988 347.027C23.331 350 31.724 350 48 350H151Z" fill="#EEE" />
        </svg>
      </div>

      <div className="ewp-label" aria-live="polite">{getLocalized(currentLayer.label)}</div>

      <div
        ref={trackRef}
        className="ewp-track"
        role="slider"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={roundedValue}
        aria-valuetext={getLocalized(currentLayer.label)}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerCancel={handlePointerUp}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        style={{ backgroundPosition: `${100 - sliderPercent}% 0` }}
      >
        <div className="ewp-thumb" style={{ left: `${sliderPercent}%` }} />
      </div>
    </div>
  )
}

// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WorkProcessViewIsland, type IProcessLayer } from './WorkProcessViewIsland.tsx'

vi.mock('../../data/i18n.ts', () => ({
  getLocalized: vi.fn((value: string | { en?: string; zh?: string }, lang?: 'en' | 'zh') => {
    if (typeof value === 'string') return value
    return value[lang ?? 'en'] ?? value.en ?? value.zh ?? ''
  }),
}))

describe('WorkProcessViewIsland', () => {
  let host: HTMLElement
  let root: Root

  beforeEach(() => {
    document.body.innerHTML = '<div id="host"></div>'
    host = document.querySelector<HTMLElement>('#host')!
    root = createRoot(host)
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('renders the existing work-process DOM structure from layers', async () => {
    await act(async () => {
      root.render(<WorkProcessViewIsland layers={createLayers()} />)
    })

    expect(host.querySelector('.embed-work-process')).toBeInstanceOf(HTMLElement)
    expect(host.querySelectorAll('.ewp-layer')).toHaveLength(2)
    expect(host.querySelector<HTMLImageElement>('.ewp-layer img')?.src).toContain('/wireframe.webp')
    expect(host.querySelector<HTMLImageElement>('.ewp-layer img')?.alt).toBe('Wireframe')
    expect(host.querySelector('.ewp-icon')?.getAttribute('aria-hidden')).toBe('true')
    expect(host.querySelector('.ewp-label')?.textContent).toBe('Rendered')
    expect(host.querySelector('.ewp-track')?.getAttribute('role')).toBe('slider')
    expect(host.querySelector('.ewp-track')?.getAttribute('aria-valuenow')).toBe('100')
    expect(host.querySelector('.ewp-track')?.getAttribute('aria-valuetext')).toBe('Rendered')
    expect(host.querySelector('.ewp-thumb')).toBeInstanceOf(HTMLElement)
  })

  it('updates the active layer with keyboard slider controls', async () => {
    await act(async () => {
      root.render(<WorkProcessViewIsland layers={createLayers()} />)
    })

    await act(async () => {
      host.querySelector<HTMLElement>('.ewp-track')?.dispatchEvent(new KeyboardEvent('keydown', {
        bubbles: true,
        key: 'ArrowLeft',
      }))
    })

    expect(host.querySelector('.ewp-label')?.textContent).toBe('Wireframe')
    expect(host.querySelector('.ewp-track')?.getAttribute('aria-valuenow')).toBe('0')
    expect(host.querySelector('.ewp-track')?.getAttribute('aria-valuetext')).toBe('Wireframe')
  })

  it('opens the current layer when the image area is clicked but ignores slider clicks', async () => {
    const onLayerClick = vi.fn()

    await act(async () => {
      root.render(<WorkProcessViewIsland layers={createLayers()} onLayerClick={onLayerClick} />)
    })

    await act(async () => {
      host.querySelector<HTMLElement>('.ewp-track')?.click()
    })

    expect(onLayerClick).not.toHaveBeenCalled()

    await act(async () => {
      host.querySelector<HTMLElement>('.embed-work-process')?.click()
    })

    expect(onLayerClick).toHaveBeenCalledWith(expect.objectContaining({ imageUrl: '/rendered.webp' }), createLayersSorted())
  })
})

function createLayers(): IProcessLayer[] {
  return [
    {
      imageUrl: '/rendered.webp',
      label: {
        en: 'Rendered',
        zh: '渲染',
      },
      zIndex: 2,
    },
    {
      imageUrl: '/wireframe.webp',
      label: {
        en: 'Wireframe',
        zh: '线框',
      },
      zIndex: 1,
    },
  ]
}

function createLayersSorted(): IProcessLayer[] {
  return [...createLayers()].sort((a, b) => a.zIndex - b.zIndex)
}

// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { IWorkProcess } from '../data/work-process.ts'
import { WorkProcessSectionIsland } from './WorkProcessSectionIsland.tsx'

const workProcessMocks = vi.hoisted(() => {
  const instances: Array<{ destroy: ReturnType<typeof vi.fn> }> = []

  return {
    instances,
    WorkProcessView: vi.fn(function MockWorkProcessView(this: { destroy: ReturnType<typeof vi.fn> }, config: {
      container: HTMLElement
      layers: IWorkProcess['layers']
      onLayerClick?: (layer: IWorkProcess['layers'][number], layers: IWorkProcess['layers']) => void
    }) {
      this.destroy = vi.fn()
      instances.push(this)
      const root = document.createElement('button')
      const firstLabel = config.layers[0]?.label
      root.className = 'embed-work-process'
      root.type = 'button'
      root.textContent = typeof firstLabel === 'string' ? firstLabel : firstLabel?.en ?? ''
      root.addEventListener('click', () => {
        if (config.layers[0]) {
          config.onLayerClick?.(config.layers[0], config.layers)
        }
      })
      config.container.appendChild(root)
    }),
    openLightbox: vi.fn(),
  }
})

vi.mock('../data/i18n.ts', () => ({
  getLocalized: vi.fn((value: string | { en?: string; zh?: string }, lang?: 'en' | 'zh') => {
    if (typeof value === 'string') return value
    return value[lang ?? 'en'] ?? value.en ?? value.zh ?? ''
  }),
}))

vi.mock('./Lightbox.ts', () => ({
  openLightbox: workProcessMocks.openLightbox,
}))

vi.mock('./WorkProcessView.ts', () => ({
  WorkProcessView: workProcessMocks.WorkProcessView,
}))

describe('WorkProcessSectionIsland', () => {
  let host: HTMLElement
  let root: Root

  beforeEach(() => {
    document.body.innerHTML = '<div id="host"></div>'
    host = document.querySelector<HTMLElement>('#host')!
    root = createRoot(host)
    workProcessMocks.instances.length = 0
    workProcessMocks.WorkProcessView.mockClear()
    workProcessMocks.openLightbox.mockClear()
  })

  afterEach(async () => {
    await act(async () => {
      root.unmount()
    })
  })

  it('renders the existing work process section structure and mounts process views', async () => {
    await act(async () => {
      root.render(<WorkProcessSectionIsland lang="en" workProcesses={[createWorkProcess(), createWorkProcess({ id: 'wp-2' })]} />)
    })

    expect(host.querySelector('.works-process-section')).toBeInstanceOf(HTMLElement)
    expect(host.querySelector('.works-section-title')?.textContent).toBe('Work Process')
    expect(host.querySelectorAll('.works-process-card.embed-card')).toHaveLength(2)
    expect(host.querySelectorAll('.works-process-host .embed-work-process')).toHaveLength(2)
    expect(host.querySelector('.embed-card-title')?.textContent).toBe('Silencer')
    expect(host.querySelector('.embed-card-desc')?.textContent).toBe('Compare stages.')
    expect(host.querySelector<HTMLButtonElement>('.works-process-open-link')?.type).toBe('button')
    expect(workProcessMocks.WorkProcessView).toHaveBeenCalledTimes(2)
  })

  it('uses localized labels and opens the final process artwork from the expand button', async () => {
    await act(async () => {
      root.render(<WorkProcessSectionIsland lang="zh" workProcesses={[createWorkProcess()]} />)
    })

    expect(host.querySelector('.works-section-title')?.textContent).toBe('制作阶段')
    expect(host.querySelector('.embed-card-title')?.textContent).toBe('消音器')
    expect(host.querySelector<HTMLButtonElement>('.works-process-open-link')?.getAttribute('aria-label')).toBe('放大查看 消音器')

    await act(async () => {
      host.querySelector<HTMLButtonElement>('.works-process-open-link')?.click()
    })

    expect(workProcessMocks.openLightbox).toHaveBeenCalledWith('3d-process-Silencer-1', [
      expect.objectContaining({ id: '3d-process-Silencer-0', url: '/wireframe.webp' }),
      expect.objectContaining({ id: '3d-process-Silencer-1', url: '/rendered.webp' }),
    ])
  })

  it('opens the clicked process layer through WorkProcessView and destroys views on unmount', async () => {
    await act(async () => {
      root.render(<WorkProcessSectionIsland lang="en" workProcesses={[createWorkProcess()]} />)
    })

    await act(async () => {
      host.querySelector<HTMLButtonElement>('.embed-work-process')?.click()
    })

    expect(workProcessMocks.openLightbox).toHaveBeenCalledWith('3d-process-Silencer-0', expect.any(Array))

    await act(async () => {
      root.unmount()
    })

    expect(workProcessMocks.instances[0]?.destroy).toHaveBeenCalledOnce()
  })

  it('does not render an empty process section', async () => {
    await act(async () => {
      root.render(<WorkProcessSectionIsland lang="en" workProcesses={[]} />)
    })

    expect(host.querySelector('.works-process-section')).toBeNull()
    expect(workProcessMocks.WorkProcessView).not.toHaveBeenCalled()
  })
})

function createWorkProcess(overrides: Partial<IWorkProcess> = {}): IWorkProcess {
  return {
    id: 'wp-silencer',
    title: {
      en: 'Silencer',
      zh: '消音器',
    },
    description: {
      en: 'Compare stages.',
      zh: '阶段对比。',
    },
    date: '2026-01-01',
    category: '3d',
    layers: [
      {
        imageUrl: '/wireframe.webp',
        label: {
          en: 'Wireframe',
          zh: '线框',
        },
        zIndex: 1,
      },
      {
        imageUrl: '/rendered.webp',
        label: {
          en: 'Rendered',
          zh: '渲染',
        },
        zIndex: 2,
      },
    ],
    ...overrides,
  }
}

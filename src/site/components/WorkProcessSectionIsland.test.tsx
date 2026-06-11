// @vitest-environment jsdom

import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { IWorkProcess } from '../../data/work-process.ts'
import { WorkProcessSectionIsland } from './WorkProcessSectionIsland.tsx'

const workProcessMocks = vi.hoisted(() => {
  return {
    openLightbox: vi.fn(),
  }
})

vi.mock('../../data/i18n.ts', () => ({
  getLocalized: vi.fn((value: string | { en?: string; zh?: string }, lang?: 'en' | 'zh') => {
    if (typeof value === 'string') return value
    return value[lang ?? 'en'] ?? value.en ?? value.zh ?? ''
  }),
}))

vi.mock('./Lightbox.ts', () => ({
  openLightbox: workProcessMocks.openLightbox,
}))

describe('WorkProcessSectionIsland', () => {
  let host: HTMLElement
  let root: Root

  beforeEach(() => {
    document.body.innerHTML = '<div id="host"></div>'
    host = document.querySelector<HTMLElement>('#host')!
    root = createRoot(host)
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
    expect(host.querySelectorAll('.ewp-track[role="slider"]')).toHaveLength(2)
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

  it('opens the clicked process layer through the React work-process island', async () => {
    await act(async () => {
      root.render(<WorkProcessSectionIsland lang="en" workProcesses={[createWorkProcess()]} />)
    })

    await act(async () => {
      host.querySelector<HTMLElement>('.ewp-track')?.dispatchEvent(new KeyboardEvent('keydown', {
        bubbles: true,
        key: 'ArrowLeft',
      }))
    })

    await act(async () => {
      host.querySelector<HTMLButtonElement>('.embed-work-process')?.click()
    })

    expect(workProcessMocks.openLightbox).toHaveBeenCalledWith('3d-process-Silencer-0', expect.any(Array))
  })

  it('does not render an empty process section', async () => {
    await act(async () => {
      root.render(<WorkProcessSectionIsland lang="en" workProcesses={[]} />)
    })

    expect(host.querySelector('.works-process-section')).toBeNull()
    expect(host.querySelector('.embed-work-process')).toBeNull()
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

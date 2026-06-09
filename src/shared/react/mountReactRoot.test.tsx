// @vitest-environment jsdom

import { act, createElement, useEffect } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountReactRoot, unmountReactRoot } from './mountReactRoot.tsx'

describe('mountReactRoot', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('renders a React node into the provided container', async () => {
    const container = document.createElement('div')

    await act(async () => {
      mountReactRoot(container, createElement('span', null, 'Mounted'))
    })

    expect(container.textContent).toBe('Mounted')
  })

  it('replaces an existing root before mounting the next node', async () => {
    const container = document.createElement('div')
    const cleanup = vi.fn()

    await act(async () => {
      mountReactRoot(container, createElement(TestComponent, { label: 'First', onUnmount: cleanup }))
    })

    await act(async () => {
      mountReactRoot(container, createElement(TestComponent, { label: 'Second' }))
    })

    expect(cleanup).toHaveBeenCalledTimes(1)
    expect(container.textContent).toBe('Second')
  })

  it('returns a cleanup function that only unmounts its own root once', async () => {
    const container = document.createElement('div')
    const firstCleanup = vi.fn()
    const secondCleanup = vi.fn()

    let cleanupFirst = () => {}
    let cleanupSecond = () => {}

    await act(async () => {
      cleanupFirst = mountReactRoot(container, createElement(TestComponent, {
        label: 'First',
        onUnmount: firstCleanup,
      }))
    })

    await act(async () => {
      cleanupSecond = mountReactRoot(container, createElement(TestComponent, {
        label: 'Second',
        onUnmount: secondCleanup,
      }))
    })

    await act(async () => {
      cleanupFirst()
      cleanupFirst()
    })

    expect(firstCleanup).toHaveBeenCalledTimes(1)
    expect(secondCleanup).not.toHaveBeenCalled()
    expect(container.textContent).toBe('Second')

    await act(async () => {
      cleanupSecond()
      cleanupSecond()
    })

    expect(secondCleanup).toHaveBeenCalledTimes(1)
    expect(container.textContent).toBe('')
  })

  it('unmountReactRoot removes the active root for a container', async () => {
    const container = document.createElement('div')
    const cleanup = vi.fn()

    await act(async () => {
      mountReactRoot(container, createElement(TestComponent, {
        label: 'Mounted',
        onUnmount: cleanup,
      }))
    })

    await act(async () => {
      unmountReactRoot(container)
      unmountReactRoot(container)
    })

    expect(cleanup).toHaveBeenCalledTimes(1)
    expect(container.textContent).toBe('')
  })
})

function TestComponent({ label, onUnmount }: { label: string; onUnmount?: () => void }) {
  useEffect(() => onUnmount, [onUnmount])

  return createElement('span', null, label)
}

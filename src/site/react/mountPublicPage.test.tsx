// @vitest-environment jsdom

import { act, createElement, useEffect } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountPublicPage } from './mountPublicPage.tsx'

describe('mountPublicPage', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('mounts a public React page into #app by default', async () => {
    const app = document.createElement('div')
    app.id = 'app'
    document.body.appendChild(app)

    await act(async () => {
      mountPublicPage(createElement('main', null, 'Public page'))
    })

    expect(app.textContent).toBe('Public page')
  })

  it('mounts into a passed container and returns an unmount cleanup', async () => {
    const container = document.createElement('section')
    const onUnmount = vi.fn()

    let cleanup = () => {}

    await act(async () => {
      cleanup = mountPublicPage(createElement(TestPage, { onUnmount }), { container })
    })

    expect(container.textContent).toBe('Mounted page')

    await act(async () => {
      cleanup()
    })

    expect(onUnmount).toHaveBeenCalledTimes(1)
    expect(container.textContent).toBe('')
  })

  it('throws a clear error when #app is unavailable', () => {
    expect(() => {
      mountPublicPage(createElement('main', null, 'Missing app'))
    }).toThrow('#app')
  })
})

function TestPage({ onUnmount }: { onUnmount: () => void }) {
  useEffect(() => onUnmount, [onUnmount])

  return createElement('main', null, 'Mounted page')
}

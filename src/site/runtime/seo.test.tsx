// @vitest-environment jsdom

import { act, createElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountReactRoot } from '../../shared/react/mountReactRoot.tsx'
import type { SEOProps } from '../../utils/seo.ts'
import { SeoEffect, useSeo } from './seo.tsx'

const updateSEOSpy = vi.hoisted(() => vi.fn())

vi.mock('../../utils/seo.ts', () => ({
  updateSEO: updateSEOSpy,
}))

describe('SeoEffect', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    updateSEOSpy.mockClear()
  })

  it('invokes updateSEO with the provided metadata', async () => {
    const props = {
      title: 'Portfolio',
      description: 'Selected work',
      canonicalPath: '/portfolio',
    } satisfies SEOProps

    await act(async () => {
      mountReactRoot(document.createElement('div'), createElement(SeoEffect, props))
    })

    expect(updateSEOSpy).toHaveBeenCalledWith(props)
  })
})

describe('useSeo', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    updateSEOSpy.mockClear()
  })

  it('invokes updateSEO from React effects', async () => {
    const props = {
      title: 'About',
      canonicalPath: '/about',
    } satisfies SEOProps

    await act(async () => {
      mountReactRoot(document.createElement('div'), createElement(TestPage, props))
    })

    expect(updateSEOSpy).toHaveBeenCalledWith(props)
  })
})

function TestPage(props: SEOProps) {
  useSeo(props)

  return createElement('main', null, 'SEO test')
}

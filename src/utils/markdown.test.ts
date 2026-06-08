// @vitest-environment jsdom

import { describe, expect, it } from 'vitest'
import { markdownToHtml } from './markdown.ts'

describe('markdownToHtml', () => {
  it('removes executable html from document markdown', () => {
    const html = markdownToHtml([
      '# Hello',
      '<script>alert(1)</script>',
      '<img src=x onerror="alert(2)">',
      '[bad](javascript:alert(3))',
    ].join('\n\n'))

    expect(html).toContain('<h1 id="hello">Hello</h1>')
    expect(html).not.toMatch(/<script/i)
    expect(html).not.toMatch(/onerror/i)
    expect(html).not.toMatch(/javascript:/i)
  })

  it('keeps code-copy buttons non-inline so CSP can block inline script', () => {
    const html = markdownToHtml('```ts\nconsole.log("safe")\n```')

    expect(html).toContain('data-copy-code')
    expect(html).not.toContain('onclick=')
  })
})

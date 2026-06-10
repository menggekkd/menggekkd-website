import { readFileSync } from 'fs'
import { resolve } from 'path'
import { describe, expect, it } from 'vitest'

const publicEntries = [
  'src/pages/about.tsx',
  'src/pages/portfolio.tsx',
  'src/pages/illustrations.tsx',
  'src/pages/3d.tsx',
  'src/pages/videos.tsx',
  'src/pages/document.tsx',
]

describe('public page entry loading contract', () => {
  it.each(publicEntries)('%s mounts before remote content initialization completes', entry => {
    const source = readFileSync(resolve(__dirname, '../..', entry), 'utf8')

    expect(source).not.toMatch(/async function init\(\): Promise<void> \{[\s\S]*await initPublicContent\(\)[\s\S]*mountPublicPage/)
  })
})

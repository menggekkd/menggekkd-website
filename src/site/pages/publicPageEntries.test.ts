import { readFileSync } from 'fs'
import { resolve } from 'path'
import { describe, expect, it } from 'vitest'

const publicEntries = [
  'src/site/pages/about.tsx',
  'src/site/pages/portfolio.tsx',
  'src/site/pages/illustrations.tsx',
  'src/site/pages/3d.tsx',
  'src/site/pages/videos.tsx',
  'src/site/pages/document.tsx',
]

describe('public page entry loading contract', () => {
  it.each(publicEntries)('%s mounts before remote content initialization completes', entry => {
    const source = readFileSync(resolve(process.cwd(), entry), 'utf8')

    expect(source).not.toMatch(/async function init\(\): Promise<void> \{[\s\S]*await initPublicContent\(\)[\s\S]*mountPublicPage/)
  })
})

import { describe, expect, it } from 'vitest'
import { artworks } from './artworks.ts'

describe('artworks data source', () => {
  it('keeps the mixed artwork catalog sorted by newest date first', () => {
    expect(artworks.map(artwork => artwork.id).slice(0, 10)).toEqual([
      'aw-20260414-001',
      'aw-20260218-001',
      'aw-20251030-001',
      'aw-20250911-001',
      'aw-20250829-001',
      'aw-20250804-001',
      'aw-20250504-001',
      'aw-20250414-001',
      'aw-20250215-001',
      'aw-20241225-001',
    ])
  })
})

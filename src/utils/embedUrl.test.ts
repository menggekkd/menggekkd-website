import { describe, expect, it } from 'vitest'
import { getSafeEmbedUrl } from './embedUrl.ts'

describe('getSafeEmbedUrl', () => {
  it('allows known embed providers and normalizes protocol-relative URLs', () => {
    expect(getSafeEmbedUrl('youtube', 'https://www.youtube.com/embed/aQeS11u-OvQ?rel=0')).toBe(
      'https://www.youtube.com/embed/aQeS11u-OvQ?rel=0',
    )
    expect(getSafeEmbedUrl('bilibili', '//player.bilibili.com/player.html?bvid=BV1LCAweAE9U')).toBe(
      'https://player.bilibili.com/player.html?bvid=BV1LCAweAE9U',
    )
  })

  it('rejects script-bearing URLs, unknown hosts, and attribute injection attempts', () => {
    expect(getSafeEmbedUrl('youtube', 'javascript:alert(1)')).toBeNull()
    expect(getSafeEmbedUrl('youtube', 'https://evil.example/embed/aQeS11u-OvQ')).toBeNull()
    expect(getSafeEmbedUrl('youtube', 'https://www.youtube.com/embed/aQeS11u-OvQ" onload="alert(1)')).toBeNull()
  })
})
